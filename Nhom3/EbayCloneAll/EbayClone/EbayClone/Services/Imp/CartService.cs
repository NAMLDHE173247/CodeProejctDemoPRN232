using EbayClone.CustomException;
using EbayClone.dto.CartManagement.request;
using EbayClone.dto.CartManagement.response;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class CartService : ICartService
    {
        private readonly SQLServerDBContext _dbContext;
        public CartService(SQLServerDBContext dbContext)
        {
            _dbContext = dbContext;
        }
        public async Task<Cart?> GetCart(int buyerId, int? page = null, int? pageSize = null)
        {
            var cart = await _dbContext.Carts
                .Include(c => c.Items.Where(i => i.isActive == true))
                    .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                .FirstOrDefaultAsync(c => c.BuyerId == buyerId);

            return cart;
        }

        public async Task<Cart> GetOrCreateCart(int buyerId)
        {
            var cart = await GetCart(buyerId);
            if (cart != null) return cart;

            cart = new Cart
            {
                BuyerId = buyerId,
                Items = new List<CartItem>()
            };

            await _dbContext.Carts.AddAsync(cart);
            return cart;
        }

        public void RemoveCartEmpty(Cart cart)
        {
            if (cart.Items.Count == 0)
                _dbContext.Carts.Remove(cart);
        }
        public async Task SaveAsync()
        {
            await _dbContext.SaveChangesAsync();
        }
    }
}
