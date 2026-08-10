using EbayClone.dto.CartManagement.request;
using EbayClone.dto.CartManagement.response;
using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface ICartService
    {
         Task<Cart?> GetCart(int buyerId, int? page = null, int? pageSize = null);
        Task<Cart> GetOrCreateCart(int buyerId);

         void RemoveCartEmpty(Cart cart);
        Task SaveAsync();

    }
}
