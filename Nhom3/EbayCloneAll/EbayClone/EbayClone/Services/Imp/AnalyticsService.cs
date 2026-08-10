using EbayClone.Services.Interface;

using StackExchange.Redis;

public class AnalyticsService : IAnalyticsService
{
    private readonly IDatabase _redis;

    public AnalyticsService(IConnectionMultiplexer redis)
    {
        _redis = redis.GetDatabase();
    }

    public async Task IncreaseProductView(int productId)
    {
        var key = $"analytics:product:view:{productId}";
        await _redis.StringIncrementAsync(key);
    }

    public async Task IncreaseProductClick(int productId)
    {
        var key = $"analytics:product:click:{productId}";
        await _redis.StringIncrementAsync(key);
    }

    public async Task<long> GetProductView(int productId)
    {
        var key = $"analytics:product:view:{productId}";
        var value = await _redis.StringGetAsync(key);

        return value.HasValue ? (long)value : 0;
    }
}