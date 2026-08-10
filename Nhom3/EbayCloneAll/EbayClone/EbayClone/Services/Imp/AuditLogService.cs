using EbayClone.Models;
using StackExchange.Redis;
using System.Text.Json;

public class AuditLogService : IAuditLogService
{
    private readonly IDatabase _redis;

    public AuditLogService(IConnectionMultiplexer redis)
    {
        _redis = redis.GetDatabase();
    }

    public async Task PushLogAsync(AuditLogQueueItem item)
    {
        var json = JsonSerializer.Serialize(item);
        await _redis.ListRightPushAsync("auditlog:queue", json);
    }
}