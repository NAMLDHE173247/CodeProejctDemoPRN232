using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface IOrderItemService
    {
        Task<List<OrderItem>> GetItemsByOrderIdAsync(int orderId);
    }
}
