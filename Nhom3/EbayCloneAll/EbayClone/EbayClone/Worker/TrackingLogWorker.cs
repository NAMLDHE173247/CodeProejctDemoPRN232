using EbayClone.Data;
using EbayClone.Helpers;
using EbayClone.Models;
using EbayClone.Options;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Options;
using StackExchange.Redis;
using System.Text.Json;

public class TrackingLogWorker : BackgroundService
{
    private readonly IConnectionMultiplexer _redis;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<TrackingLogWorker> _logger;
    private readonly TrackingOptions _options;
    private readonly SemaphoreSlim _dbWriteGate;

    public TrackingLogWorker(
        IConnectionMultiplexer redis,
        IServiceScopeFactory scopeFactory,
        IOptions<TrackingOptions> options,
        ILogger<TrackingLogWorker> logger)
    {
        _redis = redis;
        _scopeFactory = scopeFactory;
        _logger = logger;
        _options = options.Value;
        _dbWriteGate = new SemaphoreSlim(
            _options.MaxConcurrentDbWritesPerProcess,
            _options.MaxConcurrentDbWritesPerProcess);
    }

    private sealed class PendingTrackingMessage
    {
        public required string StreamMessageId { get; init; }
        public required TrackingLog Log { get; init; }
    }

    private sealed class PoisonTrackingMessage
    {
        public required string StreamMessageId { get; init; }
        public required string Reason { get; init; }
        public string? RawData { get; init; }
    }

    private sealed class ParseMessagesResult
    {
        public ParseMessagesResult(int capacity)
        {
            ValidMessages = new List<PendingTrackingMessage>(capacity);
            PoisonMessages = new List<PoisonTrackingMessage>();
        }

        public List<PendingTrackingMessage> ValidMessages { get; }
        public List<PoisonTrackingMessage> PoisonMessages { get; }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var redisDb = _redis.GetDatabase();
        var consumerName = $"{Environment.MachineName}-{Guid.NewGuid():N}";

        await EnsureConsumerGroupAsync(redisDb);

        _logger.LogInformation(
            "TrackingLogWorker started. Stream={Stream}, Group={Group}, Consumer={Consumer}",
            _options.StreamKey,
            _options.ConsumerGroup,
            consumerName);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var reclaimedEntries = await ReadClaimedEntriesAsync(redisDb, consumerName, stoppingToken);
                if (reclaimedEntries.Count > 0)
                {
                    var reclaimedParsed = ParseMessages(reclaimedEntries.ToArray());

                    await MoveParsedPoisonMessagesToDlqAsync(
                        redisDb,
                        reclaimedParsed.PoisonMessages,
                        stoppingToken);

                    if (reclaimedParsed.ValidMessages.Count > 0)
                    {
                        await ProcessMessagesAsync(redisDb, reclaimedParsed.ValidMessages, stoppingToken);
                    }

                    continue;
                }

                var newEntries = await redisDb.StreamReadGroupAsync(
                    _options.StreamKey,
                    _options.ConsumerGroup,
                    consumerName,
                    ">",
                    count: _options.ReadBatchSize);

                if (newEntries.Length == 0)
                {
                    await Task.Delay(_options.EmptyDelayMs, stoppingToken);
                    continue;
                }

                var parsed = ParseMessages(newEntries);

                await MoveParsedPoisonMessagesToDlqAsync(redisDb, parsed.PoisonMessages, stoppingToken);

                if (parsed.ValidMessages.Count > 0)
                {
                    await ProcessMessagesAsync(redisDb, parsed.ValidMessages, stoppingToken);
                }
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error in TrackingLogWorker loop");
                await Task.Delay(1000, stoppingToken);
            }
        }
    }

    private async Task EnsureConsumerGroupAsync(IDatabase redisDb)
    {
        try
        {
            await redisDb.StreamCreateConsumerGroupAsync(
                _options.StreamKey,
                _options.ConsumerGroup,
                "0-0",
                createStream: true);
        }
        catch (RedisServerException ex) when (ex.Message.Contains("BUSYGROUP"))
        {
        }
    }

    private async Task<List<StreamEntry>> ReadClaimedEntriesAsync(
        IDatabase redisDb,
        string consumerName,
        CancellationToken cancellationToken)
    {
        // OLD:
        // claimedAll.AddRange(ParseMessages(entries.ToArray()));
        // NEW:
        // Tra ve stream entries raw truoc, parse sau de co the DLQ malformed entries.
        var claimedAll = new List<StreamEntry>();
        var startId = "0-0";
        var loopGuard = 0;

        while (loopGuard < 3)
        {
            loopGuard++;

            var (nextStartId, entries) = await RedisStreamAutoClaimHelper.AutoClaimAsync(
                redisDb,
                _options.StreamKey,
                _options.ConsumerGroup,
                consumerName,
                _options.ClaimIdleMs,
                startId,
                _options.ReadBatchSize);

            if (entries.Count == 0)
            {
                break;
            }

            claimedAll.AddRange(entries);

            if (nextStartId == startId)
            {
                break;
            }

            startId = nextStartId;

            cancellationToken.ThrowIfCancellationRequested();

            if (claimedAll.Count >= _options.ReadBatchSize)
            {
                break;
            }
        }

        return claimedAll;
    }

    private ParseMessagesResult ParseMessages(StreamEntry[] entries)
    {
        // OLD:
        // Malformed entry chi log warning va skip -> de lai pending vo han.
        // NEW:
        // Tach valid va poison, poison se day qua DLQ va XACK.
        var result = new ParseMessagesResult(entries.Length);

        foreach (var entry in entries)
        {
            try
            {
                var rawData = entry.Values.FirstOrDefault(v => v.Name == "data").Value;
                if (rawData.IsNullOrEmpty)
                {
                    result.PoisonMessages.Add(new PoisonTrackingMessage
                    {
                        StreamMessageId = entry.Id,
                        Reason = "missing_data_field",
                        RawData = null
                    });
                    continue;
                }

                var log = JsonSerializer.Deserialize<TrackingLog>(rawData!);
                if (log == null)
                {
                    result.PoisonMessages.Add(new PoisonTrackingMessage
                    {
                        StreamMessageId = entry.Id,
                        Reason = "deserialized_null",
                        RawData = rawData.ToString()
                    });
                    continue;
                }

                result.ValidMessages.Add(new PendingTrackingMessage
                {
                    StreamMessageId = entry.Id,
                    Log = log
                });
            }
            catch (Exception ex)
            {
                result.PoisonMessages.Add(new PoisonTrackingMessage
                {
                    StreamMessageId = entry.Id,
                    Reason = $"json_deserialize_error:{ex.GetType().Name}",
                    RawData = entry.Values.FirstOrDefault(v => v.Name == "data").Value.ToString()
                });

                _logger.LogWarning(ex, "Malformed tracking entry {StreamMessageId}", entry.Id);
            }
        }

        return result;
    }

    private async Task ProcessMessagesAsync(
     IDatabase redisDb,
     List<PendingTrackingMessage> messages,
     CancellationToken cancellationToken)
    {
        var tasks = new List<Task>();

        foreach (var batch in Chunk(messages, _options.PersistBatchSize))
        {
            tasks.Add(ProcessBatchAsync(redisDb, batch, cancellationToken));
        }

        await Task.WhenAll(tasks);
    }
    private async Task ProcessBatchAsync(
    IDatabase redisDb,
    List<PendingTrackingMessage> batch,
    CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        await _dbWriteGate.WaitAsync(cancellationToken);

        try
        {
            using var scope = _scopeFactory.CreateScope();
            var inserter = scope.ServiceProvider.GetRequiredService<TrackingBulkInserter>();

            var logs = batch.Select(x => x.Log).ToList();
            await inserter.BulkInsertIdempotentAsync(logs, cancellationToken);

            var ackMessageIds = batch
                .Select(x => (RedisValue)x.StreamMessageId)
                .ToArray();

            if (ackMessageIds.Length > 0)
            {
                await redisDb.StreamAcknowledgeAsync(
                    _options.StreamKey,
                    _options.ConsumerGroup,
                    ackMessageIds);

                await ClearFailureCountersAsync(
                    redisDb,
                    batch.Select(x => x.StreamMessageId).ToList());
            }
        }
        catch (Exception ex)
        {
            if (IsPoisonPersistenceException(ex))
            {
                _logger.LogError(ex, "Poison batch -> DLQ");

                await MovePendingMessagesToDlqAsync(
                    redisDb,
                    batch,
                    "poison_persistence",
                    ex,
                    cancellationToken);
            }
            else
            {
                _logger.LogError(ex, "Batch failed -> retry");

                await TryMoveMessagesExceededDeliveryToDlqAsync(
                    redisDb,
                    batch,
                    ex,
                    cancellationToken);
            }
        }
        finally
        {
            _dbWriteGate.Release();
        }

        if (_options.DbWriteCooldownMs > 0)
        {
            await Task.Delay(_options.DbWriteCooldownMs, cancellationToken);
        }
    }
    private static bool IsPoisonPersistenceException(Exception ex)
    {
        Exception? current = ex;

        while (current != null)
        {
            if (current is SqlException sqlEx)
            {
                var msg = sqlEx.Message;

                if (msg.Contains("String or binary data would be truncated", StringComparison.OrdinalIgnoreCase) ||
                    msg.Contains("Cannot insert the value NULL", StringComparison.OrdinalIgnoreCase) ||
                    msg.Contains("Error converting data type", StringComparison.OrdinalIgnoreCase) ||
                    msg.Contains("Arithmetic overflow error", StringComparison.OrdinalIgnoreCase) ||
                    msg.Contains("Violation of CHECK constraint", StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }

            current = current.InnerException;
        }

        return false;
    }

    private async Task TryMoveMessagesExceededDeliveryToDlqAsync(
        IDatabase redisDb,
        List<PendingTrackingMessage> batch,
        Exception originalException,
        CancellationToken cancellationToken)
    {
        if (_options.MaxDeliveryCountBeforeDlq <= 0 || batch.Count == 0)
        {
            return;
        }

        var exceededMessages = new List<PendingTrackingMessage>();

        foreach (var message in batch)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var key = BuildFailureCountKey(message.StreamMessageId);
            var deliveryCount = (long)await redisDb.StringIncrementAsync(key);

            if (_options.FailureCounterTtlHours > 0)
            {
                await redisDb.KeyExpireAsync(key, TimeSpan.FromHours(_options.FailureCounterTtlHours));
            }

            if (deliveryCount >= _options.MaxDeliveryCountBeforeDlq)
            {
                exceededMessages.Add(message);
            }
        }

        if (exceededMessages.Count == 0)
        {
            return;
        }

        _logger.LogError(
            originalException,
            "{Count} tracking messages exceeded max delivery ({MaxDelivery}) and will be moved to DLQ",
            exceededMessages.Count,
            _options.MaxDeliveryCountBeforeDlq);

        await MovePendingMessagesToDlqAsync(
            redisDb,
            exceededMessages,
            "max_delivery_exceeded",
            originalException,
            cancellationToken);
    }

    private async Task MoveParsedPoisonMessagesToDlqAsync(
        IDatabase redisDb,
        List<PoisonTrackingMessage> poisonMessages,
        CancellationToken cancellationToken)
    {
        if (poisonMessages.Count == 0)
        {
            return;
        }

        var ackMessageIds = new List<RedisValue>(poisonMessages.Count);

        foreach (var poison in poisonMessages)
        {
            cancellationToken.ThrowIfCancellationRequested();

            try
            {
                await redisDb.StreamAddAsync(
                    _options.DeadLetterStreamKey,
                    new NameValueEntry[]
                    {
                        new("data", poison.RawData ?? string.Empty),
                        new("reason", poison.Reason),
                        new("sourceStream", _options.StreamKey),
                        new("sourceMessageId", poison.StreamMessageId),
                        new("failedAtUtc", DateTime.UtcNow.ToString("O"))
                    },
                    maxLength: _options.StreamMaxLength,
                    useApproximateMaxLength: true);

                ackMessageIds.Add(poison.StreamMessageId);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed moving malformed tracking message {StreamMessageId} to DLQ",
                    poison.StreamMessageId);
            }
        }

        if (ackMessageIds.Count > 0)
        {
            await redisDb.StreamAcknowledgeAsync(
                _options.StreamKey,
                _options.ConsumerGroup,
                ackMessageIds.ToArray());

            await ClearFailureCountersAsync(
                redisDb,
                ackMessageIds.Select(x => x.ToString()).ToList());
        }
    }

    private async Task MovePendingMessagesToDlqAsync(
        IDatabase redisDb,
        List<PendingTrackingMessage> messages,
        string reason,
        Exception? workerException,
        CancellationToken cancellationToken)
    {
        if (messages.Count == 0)
        {
            return;
        }

        var ackMessageIds = new List<RedisValue>(messages.Count);

        foreach (var message in messages)
        {
            cancellationToken.ThrowIfCancellationRequested();

            try
            {
                var payload = JsonSerializer.Serialize(message.Log);

                await redisDb.StreamAddAsync(
                    _options.DeadLetterStreamKey,
                    new NameValueEntry[]
                    {
                        new("data", payload),
                        new("reason", reason),
                        new("sourceStream", _options.StreamKey),
                        new("sourceMessageId", message.StreamMessageId),
                        new("failedAtUtc", DateTime.UtcNow.ToString("O")),
                        new("workerException", workerException?.GetType().Name ?? string.Empty)
                    },
                    maxLength: _options.StreamMaxLength,
                    useApproximateMaxLength: true);

                ackMessageIds.Add(message.StreamMessageId);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Failed moving tracking message {StreamMessageId} to DLQ",
                    message.StreamMessageId);
            }
        }

        if (ackMessageIds.Count > 0)
        {
            await redisDb.StreamAcknowledgeAsync(
                _options.StreamKey,
                _options.ConsumerGroup,
                ackMessageIds.ToArray());

            await ClearFailureCountersAsync(
                redisDb,
                ackMessageIds.Select(x => x.ToString()).ToList());
        }
    }

    private string BuildFailureCountKey(string streamMessageId)
    {
        var prefix = string.IsNullOrWhiteSpace(_options.FailureCounterKeyPrefix)
            ? "tracking:failcnt"
            : _options.FailureCounterKeyPrefix;

        return $"{prefix}:{_options.ConsumerGroup}:{streamMessageId}";
    }

    private async Task ClearFailureCountersAsync(IDatabase redisDb, List<string> streamMessageIds)
    {
        if (streamMessageIds.Count == 0)
        {
            return;
        }

        var keys = streamMessageIds
            .Select(id => (RedisKey)BuildFailureCountKey(id))
            .ToArray();

        if (keys.Length > 0)
        {
            await redisDb.KeyDeleteAsync(keys);
        }
    }

    private static IEnumerable<List<T>> Chunk<T>(List<T> source, int size)
    {
        for (int i = 0; i < source.Count; i += size)
        {
            yield return source.GetRange(i, Math.Min(size, source.Count - i));
        }
    }
}
