using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface ICartItemService
    {
        Task<CartItem> GetItemOrThrowAsync(Cart cart, int variantId);
        Task AddOrUpdateItemAsync(Cart cart, int variantId, int quantity);
        Task UpdateItemQuantityAsync(Cart cart, int variantId, int quantity);
        Task SubtractItemAsync(Cart cart, int variantId);
        Task RemoveItemAsync(Cart cart, int variantId);
    }
}
