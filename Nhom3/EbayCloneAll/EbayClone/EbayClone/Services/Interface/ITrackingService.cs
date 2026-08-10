using System.Threading.Tasks;

public interface ITrackingService
{
    Task PushAsync(
        string eventType,
        string entityType,
        string? entityId = null,
        object? metadata = null);

    Task TrackViewHomepage();

    Task TrackBeginSearch(string? source = null);

    Task TrackViewProduct(int productId, int? sellerId = null, string? listingType = null);

    Task TrackSearch(
        string keyword,
        string? category = null,
        int? totalResults = null,
        long? queryDurationMs = null);

    Task TrackApplyFilter(
        string filterType,
        string? filterValue = null,
        string? keyword = null,
        string? category = null);

    Task TrackClickProduct(
        int productId,
        string? source = null,
        string? keyword = null,
        string? category = null);

    Task TrackAddToCart(
        int productId,
        int quantity,
        int? sellerId = null,
        decimal? price = null);

    Task TrackAddToWatchlist(int productId, int? sellerId = null, string? listingType = null);

    Task TrackPlaceBid(
        int auctionId,
        int bidId,
        decimal bidAmount,
        int? productId = null,
        int? sellerId = null);

    Task TrackViewCart();

    Task TrackRemoveFromCart(int productId, int? quantity = null);

    Task TrackClickCheckout(int? cartId = null, decimal? cartValue = null);

    Task TrackViewCheckout(int? orderId = null);

    Task TrackConfirmPurchase(int? orderId = null, decimal? totalAmount = null);

    Task TrackPurchase(int productId, decimal price, int? orderId = null);

    Task TrackPurchaseSuccess(int orderId, decimal? totalAmount = null);

    Task TrackCancelOrder(int orderId, string reason, string cancelledBy);

    Task TrackOpenDispute(int orderId, string? reason = null, string? disputeType = null);

    Task TrackCreateListing(int? productId = null, int? categoryId = null, bool? isAuction = null);

    Task TrackPublishListing(int productId, int? categoryId = null, bool? isAuction = null);
}
