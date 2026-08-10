using EbayClone.dto.OrderManagement.request;
using EbayClone.dto.OrderManagement.response;
using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface IOrderService
    {
        public Task<List<OrderResponseDto>> GetAllOrderAsync();
        public Task<OrderResponseDto> GetOrderByIdAsync(int orderId);
        public Task<List<Order>> FilterOrderAsync(OrderSearchDto dto, int userid);
        public Task<List<OrderResponseDto>> GetOrdersAwaitingConfirmation(int userId);
        public Task<List<OrderResponseDto>> GetOrdersHistory(int userId);
        public Task<OrderConfirmDetailResponse> GetOrderConfirmDetail(int orderId, int userId);
        public Task<AdminOrderDetailResponse> GetOrderConfirmDetailForAdmin(int orderId);
        public Task<OrderConfirmDetailResponse> ConfirmOrderReceipt(int orderId, int userId);
        public Task<List<OrderResponseDto>> GetPendingOrdersForSeller(int sellerId);
        public Task<OrderConfirmDetailResponse> ConfirmOrderShipping(int orderId, int sellerId);
        public Task<List<OrderResponseDto>> GetSellerOrdersHistory(int sellerId);
        public Task<OrderConfirmDetailResponse> ConfirmOrderShipped(int orderId, int sellerId);
        public Task<OrderConfirmDetailResponse> CancelOrderBySeller(int orderId, int sellerId);
        public Task<OnHoldMoneyReponse> OnHoldMoneyReponse();
        public Task<EbayClone.dto.common.PagedResult<DisbursementResponseDto>> GetDisbursementsAsync(int page, int pageSize);
        public Task<EbayClone.dto.common.PagedResult<OrderResponseDto>> GetOrdersForAdminAsync(OrderSearchDto dto, int page, int pageSize);
        public Task<UpdateShippedDateDto> UpdateShippedDateAsync(int orderId, string trackingNumber);
    }
}
