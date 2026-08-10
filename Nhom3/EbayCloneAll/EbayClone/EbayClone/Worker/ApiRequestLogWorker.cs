using EbayClone.Model;
using EbayClone.Models;
using EbayClone.Options;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace EbayClone.Worker
{
    public class ApiRequestLogWorker : BackgroundService
    {
        private readonly IApiRequestLogBuffer _buffer;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ApiRequestLoggingOptions _options;
        private readonly ILogger<ApiRequestLogWorker> _logger;

        public ApiRequestLogWorker(
            IApiRequestLogBuffer buffer,
            IServiceScopeFactory scopeFactory,
            IOptions<ApiRequestLoggingOptions> options,
            ILogger<ApiRequestLogWorker> logger)
        {
            _buffer = buffer;
            _scopeFactory = scopeFactory;
            _options = options.Value;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var batch = new List<ApiRequestTelemetryItem>(_options.FlushBatchSize);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    batch.Clear();

                    if (await _buffer.Reader.WaitToReadAsync(stoppingToken))
                    {
                        while (batch.Count < _options.FlushBatchSize &&
                               _buffer.Reader.TryRead(out var item))
                        {
                            batch.Add(item);
                        }
                    }

                    if (batch.Count == 0)
                    {
                        await Task.Delay(_options.WorkerEmptyDelayMs, stoppingToken);
                        continue;
                    }

                    await PersistBatchAsync(batch, stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "ApiRequestLogWorker failed to persist telemetry batch");
                    await Task.Delay(_options.FlushIntervalMs, stoppingToken);
                }
            }

            await DrainRemainingAsync(stoppingToken);
        }

        private async Task DrainRemainingAsync(CancellationToken stoppingToken)
        {
            var remaining = new List<ApiRequestTelemetryItem>(_options.FlushBatchSize);

            while (_buffer.Reader.TryRead(out var item))
            {
                remaining.Add(item);

                if (remaining.Count >= _options.FlushBatchSize)
                {
                    await PersistBatchAsync(remaining, stoppingToken);
                    remaining.Clear();
                }
            }

            if (remaining.Count > 0)
            {
                await PersistBatchAsync(remaining, stoppingToken);
            }
        }

        private async Task PersistBatchAsync(
            List<ApiRequestTelemetryItem> batch,
            CancellationToken cancellationToken)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();

            var minuteStats = batch
                .GroupBy(item => new
                {
                    BucketStartUtc = ToMinuteBucket(item.CreatedAtUtc),
                    item.Method,
                    item.RouteTemplate
                })
                .Select(group => new ApiEndpointMinuteStat
                {
                    BucketStartUtc = group.Key.BucketStartUtc,
                    Method = group.Key.Method,
                    RouteTemplate = group.Key.RouteTemplate,
                    RequestCount = group.LongCount(),
                    SuccessCount = group.LongCount(item => item.StatusCode is >= 200 and < 400),
                    ClientErrorCount = group.LongCount(item => item.StatusCode is >= 400 and < 500),
                    ServerErrorCount = group.LongCount(item => item.StatusCode >= 500),
                    SlowCount = group.LongCount(item => item.IsSlowRequest),
                    TotalDurationMs = group.Sum(item => (long)item.DurationMs),
                    MaxDurationMs = group.Max(item => item.DurationMs)
                })
                .ToList();

            await UpsertMinuteStatsAsync(db, minuteStats, cancellationToken);

            var rawLogs = batch
                .Where(ShouldPersistRawLog)
                .Select(item => new ApiRequestLog
                {
                    TraceId = item.TraceId,
                    CreatedAtUtc = item.CreatedAtUtc,
                    Method = item.Method,
                    RouteTemplate = item.RouteTemplate,
                    Path = item.Path,
                    StatusCode = item.StatusCode,
                    DurationMs = item.DurationMs,
                    UserId = item.UserId,
                    IpAddress = item.IpAddress,
                    UserAgent = item.UserAgent,
                    ExceptionType = item.ExceptionType,
                    ErrorCode = item.ErrorCode,
                    IsSlowRequest = item.IsSlowRequest
                })
                .ToList();

            if (rawLogs.Count > 0)
            {
                await db.ApiRequestLogs.AddRangeAsync(rawLogs, cancellationToken);
            }

            await db.SaveChangesAsync(cancellationToken);
        }

        private async Task UpsertMinuteStatsAsync(
            SQLServerDBContext db,
            List<ApiEndpointMinuteStat> batchStats,
            CancellationToken cancellationToken)
        {
            if (batchStats.Count == 0)
            {
                return;
            }

            var minBucket = batchStats.Min(stat => stat.BucketStartUtc);
            var maxBucket = batchStats.Max(stat => stat.BucketStartUtc);
            var methods = batchStats.Select(stat => stat.Method).Distinct().ToList();
            var routeTemplates = batchStats.Select(stat => stat.RouteTemplate).Distinct().ToList();

            var existing = await db.ApiEndpointMinuteStats
                .Where(stat =>
                    stat.BucketStartUtc >= minBucket &&
                    stat.BucketStartUtc <= maxBucket &&
                    methods.Contains(stat.Method) &&
                    routeTemplates.Contains(stat.RouteTemplate))
                .ToListAsync(cancellationToken);

            var existingMap = existing.ToDictionary(
                stat => CreateKey(stat.BucketStartUtc, stat.Method, stat.RouteTemplate));

            foreach (var stat in batchStats)
            {
                var key = CreateKey(stat.BucketStartUtc, stat.Method, stat.RouteTemplate);

                if (existingMap.TryGetValue(key, out var current))
                {
                    current.RequestCount += stat.RequestCount;
                    current.SuccessCount += stat.SuccessCount;
                    current.ClientErrorCount += stat.ClientErrorCount;
                    current.ServerErrorCount += stat.ServerErrorCount;
                    current.SlowCount += stat.SlowCount;
                    current.TotalDurationMs += stat.TotalDurationMs;
                    current.MaxDurationMs = Math.Max(current.MaxDurationMs, stat.MaxDurationMs);
                    continue;
                }

                await db.ApiEndpointMinuteStats.AddAsync(stat, cancellationToken);
            }
        }

        private bool ShouldPersistRawLog(ApiRequestTelemetryItem item)
        {
            if (item.StatusCode >= 500)
            {
                return _options.PersistServerErrors;
            }

            if (item.StatusCode >= 400)
            {
                return _options.PersistClientErrors;
            }

            if (item.IsSlowRequest)
            {
                return _options.PersistSlowRequests;
            }

            if (!_options.PersistRawSuccessRequests)
            {
                return false;
            }

            if (_options.SuccessRequestSampleRate >= 1)
            {
                return true;
            }

            if (_options.SuccessRequestSampleRate <= 0)
            {
                return false;
            }

            return Random.Shared.NextDouble() < _options.SuccessRequestSampleRate;
        }

        private static DateTime ToMinuteBucket(DateTime valueUtc)
        {
            var normalizedUtc = valueUtc.Kind == DateTimeKind.Utc
                ? valueUtc
                : DateTime.SpecifyKind(valueUtc, DateTimeKind.Utc);

            return new DateTime(
                normalizedUtc.Year,
                normalizedUtc.Month,
                normalizedUtc.Day,
                normalizedUtc.Hour,
                normalizedUtc.Minute,
                0,
                DateTimeKind.Utc);
        }

        private static string CreateKey(DateTime bucketStartUtc, string method, string routeTemplate)
            => $"{bucketStartUtc:O}|{method}|{routeTemplate}";
    }
}
