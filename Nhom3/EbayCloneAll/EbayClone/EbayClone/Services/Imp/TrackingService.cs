using EbayClone.Enums;
using EbayClone.Helpers;
using EbayClone.Models;
using EbayClone.Options;
using EbayClone.Services.Interface;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using StackExchange.Redis;
using System.Security.Claims;
using System.Text.Json;

public class TrackingService : ITrackingService
{
    private readonly IDatabase _redis;
    private readonly IHttpContextAccessor _http;
    private readonly TrackingOptions _options;
    private readonly ITrackingIngressBuffer _buffer;
    private readonly ILogger<TrackingService> _logger;

    public TrackingService(
        IConnectionMultiplexer redis,
        IHttpContextAccessor http,
        IOptions<TrackingOptions> options,
        ITrackingIngressBuffer buffer,
        ILogger<TrackingService> logger)
    {
        _redis = redis.GetDatabase();
        _http = http;
        _options = options.Value;
        _buffer = buffer;
        _logger = logger;
    }

    private int? GetUserId()
    {
        var user = _http.HttpContext?.User;

        if (user?.Identity?.IsAuthenticated == true)
        {
            var claim = user.FindFirst(ClaimTypes.NameIdentifier)
                        ?? user.FindFirst("userId");

            if (claim != null && int.TryParse(claim.Value, out var userId))
            {
                return userId;
            }
        }

        return null;
    }
    private static string TrimJson(string json, int maxLength)
    {
        if (string.IsNullOrEmpty(json)) return json;

        return json.Length <= maxLength
            ? json
            : json.Substring(0, maxLength);
    }

    private static string? ToEntityId(int? id) => id?.ToString();

    private Task PushPageEventAsync(string eventType, string pageName, object? metadata = null)
        => PushAsync(eventType, "page", pageName, metadata);

    public async Task PushAsync(
        string eventType,
        string entityType,
        string? entityId = null,
        object? metadata = null)
    {
        var log = new TrackingLog
        {
            Id = Guid.NewGuid(),
            UserId = GetUserId(),
            EventType = eventType,
            EntityType = entityType,
            EntityId = entityId,
            Metadata = metadata != null
    ? TrimJson(JsonSerializer.Serialize(metadata), 2000)
    : null,
            IpAddress = _http.HttpContext?.Connection?.RemoteIpAddress?.ToString(),
            Device = _http.HttpContext?.Request?.Headers["User-Agent"].ToString(),
            SessionId = _http.HttpContext?.TraceIdentifier,
            CreatedAt = DateTime.UtcNow
        };
        var queued = await _buffer.TryQueueAsync(log);
        if (queued) return;

        if (!_options.ProducerFallbackDirectToRedisWhenBufferFull)
        {
            _logger.LogWarning(
                "Tracking buffer is full and fallback is disabled. Dropping tracking log {TrackingLogId}",
                log.Id);
            return;
        }

        try
        {
            var json = JsonSerializer.Serialize(log);

            await _redis.StreamAddAsync(
                _options.StreamKey,
                new NameValueEntry[] { new("data", json) },
                maxLength: _options.StreamMaxLength,
                useApproximateMaxLength: true);

            _logger.LogWarning(
                "Tracking buffer is full. Fallback to Redis stream was used for tracking log {TrackingLogId}",
                log.Id);
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Failed to fallback tracking log {TrackingLogId} to Redis stream {StreamKey}",
                log.Id,
                _options.StreamKey);
        }
    }

    public Task TrackViewHomepage()
        => PushPageEventAsync(TrackingEventType.VIEW_HOMEPAGE, "homepage");

    public Task TrackBeginSearch(string? source = null)
        => PushAsync(
            TrackingEventType.BEGIN_SEARCH,
            "search",
            source ?? "global",
            new { source });

    public async Task TrackViewProduct(int productId, int? sellerId = null, string? listingType = null)
    {
        var httpContext = _http.HttpContext;

        var userId = GetUserId();
        var ip = httpContext?.Connection?.RemoteIpAddress?.ToString() ?? "unknown";

        var viewerKey = userId != null ? $"u:{userId}" : $"ip:{ip}";
        var dedupeKey = $"tracking:view:{viewerKey}:product:{productId}";

        var isFirst = await _redis.StringSetAsync(
            dedupeKey,
            "1",
            expiry: TimeSpan.FromMinutes(30),
            when: When.NotExists);

        if (!isFirst)
        {
            return;
        }

        _ = PushAsync(
            TrackingEventType.VIEW_PRODUCT,
            "product",
            productId.ToString(),
            new
            {
                sellerId,
                listingType
            });

        var todayKey = TrackingRedisKeys.ProductViewDailyKey(DateTime.UtcNow);
        var batch = _redis.CreateBatch();

        var incrTask = batch.SortedSetIncrementAsync(todayKey, productId.ToString(), 1);
        var expTask = batch.KeyExpireAsync(todayKey, TimeSpan.FromDays(_options.AnalyticsKeyTtlDays));

        batch.Execute();
        await Task.WhenAll(incrTask, expTask);
    }

    public Task TrackSearch(
        string keyword,
        string? category = null,
        int? totalResults = null,
        long? queryDurationMs = null)
        => PushAsync(
            TrackingEventType.SEARCH,
            "keyword",
            keyword,
            new
            {
                category,
                totalResults,
                queryDurationMs,
                hasResults = totalResults.HasValue ? totalResults.Value > 0 : (bool?)null
            });

    public Task TrackApplyFilter(
        string filterType,
        string? filterValue = null,
        string? keyword = null,
        string? category = null)
        => PushAsync(
            TrackingEventType.APPLY_FILTER,
            "search_filter",
            filterType,
            new
            {
                filterType,
                filterValue,
                keyword,
                category
            });

    public Task TrackClickProduct(
        int productId,
        string? source = null,
        string? keyword = null,
        string? category = null)
        => PushAsync(
            TrackingEventType.CLICK_PRODUCT,
            "product",
            productId.ToString(),
            new
            {
                source,
                keyword,
                category
            });

    public Task TrackAddToCart(
        int productId,
        int quantity,
        int? sellerId = null,
        decimal? price = null)
        => PushAsync(
            TrackingEventType.ADD_TO_CART,
            "product",
            productId.ToString(),
            new
            {
                quantity,
                sellerId,
                price
            });

    public Task TrackAddToWatchlist(int productId, int? sellerId = null, string? listingType = null)
        => PushAsync(
            TrackingEventType.ADD_TO_WATCHLIST,
            "product",
            productId.ToString(),
            new
            {
                sellerId,
                listingType
            });

    public Task TrackPlaceBid(
        int auctionId,
        int bidId,
        decimal bidAmount,
        int? productId = null,
        int? sellerId = null)
        => PushAsync(
            TrackingEventType.PLACE_BID,
            "auction",
            auctionId.ToString(),
            new
            {
                bidId,
                bidAmount,
                productId,
                sellerId
            });

    public Task TrackViewCart()
        => PushPageEventAsync(TrackingEventType.VIEW_CART, "cart");

    public Task TrackRemoveFromCart(int productId, int? quantity = null)
        => PushAsync(
            TrackingEventType.REMOVE_FROM_CART,
            "product",
            productId.ToString(),
            new { quantity });

    public Task TrackClickCheckout(int? cartId = null, decimal? cartValue = null)
        => PushAsync(
            TrackingEventType.INITIATE_CHECKOUT,
            "cart",
            ToEntityId(cartId),
            new { cartValue });

    public Task TrackViewCheckout(int? orderId = null)
        => PushAsync(
            TrackingEventType.VIEW_CHECKOUT,
            "checkout",
            ToEntityId(orderId));

    public Task TrackConfirmPurchase(int? orderId = null, decimal? totalAmount = null)
        => PushAsync(
            TrackingEventType.CONFIRM_PURCHASE,
            "checkout",
            ToEntityId(orderId),
            new { totalAmount });

    public Task TrackPurchase(int productId, decimal price, int? orderId = null)
        => PushAsync(
            TrackingEventType.PURCHASE,
            "product",
            productId.ToString(),
            new
            {
                price,
                orderId
            });

    public Task TrackPurchaseSuccess(int orderId, decimal? totalAmount = null)
        => PushAsync(
            TrackingEventType.PURCHASE_SUCCESS,
            "order",
            orderId.ToString(),
            new { totalAmount });

    public Task TrackCancelOrder(int orderId, string reason, string cancelledBy)
        => PushAsync(
            TrackingEventType.CANCEL_ORDER,
            "order",
            orderId.ToString(),
            new
            {
                reason,
                cancelledBy
            });

    public Task TrackOpenDispute(int orderId, string? reason = null, string? disputeType = null)
        => PushAsync(
            TrackingEventType.OPEN_DISPUTE,
            "order",
            orderId.ToString(),
            new
            {
                reason,
                disputeType
            });

    public Task TrackCreateListing(int? productId = null, int? categoryId = null, bool? isAuction = null)
        => PushAsync(
            TrackingEventType.CREATE_LISTING,
            "listing",
            ToEntityId(productId),
            new
            {
                categoryId,
                isAuction
            });

    public Task TrackPublishListing(int productId, int? categoryId = null, bool? isAuction = null)
        => PushAsync(
            TrackingEventType.PUBLISH_LISTING,
            "listing",
            productId.ToString(),
            new
            {
                categoryId,
                isAuction
            });
}
