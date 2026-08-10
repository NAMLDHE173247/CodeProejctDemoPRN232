using EbayClone.Model;
using EbayClone.Models;
using StackExchange.Redis;
using System.Text.Json;

public class AuditLogWorker : BackgroundService
{
    private readonly IConnectionMultiplexer _redis;
    private readonly IServiceScopeFactory _scopeFactory;

    public AuditLogWorker(
        IConnectionMultiplexer redis,
        IServiceScopeFactory scopeFactory)
    {
        _redis = redis;
        _scopeFactory = scopeFactory;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var redisDb = _redis.GetDatabase();

        while (!stoppingToken.IsCancellationRequested)
        {
            var batch = new List<AuditLogQueueItem>();

            for (int i = 0; i < 500; i++)
            {
                var value = await redisDb.ListLeftPopAsync("auditlog:queue");

                if (value.IsNullOrEmpty)
                    break;

                var item = JsonSerializer.Deserialize<AuditLogQueueItem>(value);
                if (item != null)
                    batch.Add(item);
            }

            if (batch.Count > 0)
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();

                foreach (var item in batch)
                {
                    db.AuditLogs.Add(item.AuditLog);

                    if (item.SensitiveData.Any())
                        db.Set<AuditLogSensitiveData>().AddRange(item.SensitiveData);
                }

                await db.SaveChangesAsync(stoppingToken);
            }

            await Task.Delay(200, stoppingToken);
        }
    }
}