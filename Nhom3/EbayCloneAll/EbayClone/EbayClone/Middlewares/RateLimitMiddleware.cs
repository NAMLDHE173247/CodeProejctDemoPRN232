using StackExchange.Redis;
using IDatabase = StackExchange.Redis.IDatabase;

namespace EbayClone.Middlewares
{
    public class RateLimitMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IDatabase _redis;
        private readonly double _capacityToken;
        private readonly double _refillRate;
        private const string luaScript = "local key = KEYS[1]\r\nlocal capacity = tonumber(ARGV[1])\r\nlocal refill_rate = tonumber(ARGV[2])\r\nlocal now = tonumber(ARGV[3])\r\nlocal requested = 1\r\n\r\nlocal bucket = redis.call('HMGET', key, 'tokens', 'last_refill_time')\r\nlocal tokens = tonumber(bucket[1])\r\nlocal last_refill_time = tonumber(bucket[2])\r\n\r\nif tokens == nil then\r\n    tokens = capacity - requested\r\n    last_refill_time = now\r\nelse\r\n    local delta = math.max(0, now - last_refill_time)\r\n    local gained = delta * refill_rate\r\n    tokens = math.min(capacity, tokens + gained)\r\n    \r\n    if tokens >= requested then\r\n        tokens = tokens - requested\r\n        last_refill_time = now\r\n    else\r\n        return 0\r\n    end\r\nend\r\n\r\nredis.call('HMSET', key, 'tokens', tokens, 'last_refill_time', last_refill_time)\r\nredis.call('EXPIRE', key, 3600)\r\nreturn 1";
        public RateLimitMiddleware(RequestDelegate requestDelegate, IConnectionMultiplexer redis, IConfiguration configuration)
        {
            _next = requestDelegate;
            _redis = redis.GetDatabase();
            _capacityToken = configuration.GetValue<double>("Redis:Capacity");
            _refillRate = configuration.GetValue<double>("Redis:RefillRate");
        }
        public async Task InvokeAsync(HttpContext context)
        {
            var clientIp = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            var key = $"ratelimit:{clientIp}";

            try
            {
                var result = await _redis.ScriptEvaluateAsync(
                    luaScript,
                    new RedisKey[] { key },
                    new RedisValue[] { _capacityToken, _refillRate, DateTimeOffset.UtcNow.ToUnixTimeSeconds() });

                if ((int)result == 0)
                {
                    context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                    context.Response.Headers["Retry-After"] = "5";
                    await context.Response.WriteAsJsonAsync(new { error = "Too many requests. Please try again later." });
                    return;
                }
            }
            catch (Exception ex)
            {
            }
            await _next(context);
        }
    }
}
