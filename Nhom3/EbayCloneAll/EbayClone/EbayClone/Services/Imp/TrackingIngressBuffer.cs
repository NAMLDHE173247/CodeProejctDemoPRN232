using EbayClone.Models;
using EbayClone.Options;
using EbayClone.Services.Interface;
using Microsoft.Extensions.Options;
using StackExchange.Redis;
using System.Text.Json;
using System.Threading.Channels;

namespace EbayClone.Services.Background
{
    public class TrackingIngressBuffer : BackgroundService, ITrackingIngressBuffer
    {
        private readonly Channel<TrackingLog> _channel;
        private readonly IDatabase _redis;
        private readonly TrackingOptions _options;
        private readonly ILogger<TrackingIngressBuffer> _logger;

        public TrackingIngressBuffer(
            IConnectionMultiplexer redis,
            IOptions<TrackingOptions> options,
            ILogger<TrackingIngressBuffer> logger)
        {
            _redis = redis.GetDatabase();
            _options = options.Value;
            _logger = logger;

            _channel = Channel.CreateBounded<TrackingLog>(new BoundedChannelOptions(_options.ProducerBufferCapacity)
            {

                FullMode = BoundedChannelFullMode.Wait,
                SingleReader = true,
                SingleWriter = false
            });
        }

        public async ValueTask<bool> TryQueueAsync(TrackingLog log, CancellationToken cancellationToken = default)
        {
            await _channel.Writer.WriteAsync(log, cancellationToken);
            return true;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var buffer = new List<TrackingLog>(_options.ProducerFlushBatchSize);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    buffer.Clear();

                    if (await _channel.Reader.WaitToReadAsync(stoppingToken))
                    {
                        while (buffer.Count < _options.ProducerFlushBatchSize &&
                               _channel.Reader.TryRead(out var item))
                        {
                            buffer.Add(item);
                        }
                    }

                    if (buffer.Count == 0)
                    {
                        await Task.Delay(_options.ProducerFlushIntervalMs, stoppingToken);
                        continue;
                    }

                    await FlushBatchAsync(buffer);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "TrackingIngressBuffer flush failed");
                    await Task.Delay(500, stoppingToken);
                }
            }

            var remaining = new List<TrackingLog>(_options.ProducerFlushBatchSize);
            while (_channel.Reader.TryRead(out var item))
            {
                remaining.Add(item);

                if (remaining.Count >= _options.ProducerFlushBatchSize)
                {
                    await FlushBatchAsync(remaining);
                    remaining.Clear();
                }
            }

            if (remaining.Count > 0)
            {
                await FlushBatchAsync(remaining);
            }
        }

        private async Task FlushBatchAsync(List<TrackingLog> logs)
        {
            var batch = _redis.CreateBatch();
            var tasks = new List<Task>(logs.Count);

            foreach (var log in logs)
            {
                var json = JsonSerializer.Serialize(log);

                tasks.Add(batch.StreamAddAsync(
                    _options.StreamKey,
                    new NameValueEntry[] { new("data", json) },
                    maxLength: _options.StreamMaxLength,
                    useApproximateMaxLength: true));
            }

            batch.Execute();
            await Task.WhenAll(tasks);
        }
    }
}
