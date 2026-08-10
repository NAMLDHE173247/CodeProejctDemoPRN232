using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class OrderItemService : IOrderItemService
    {
        private readonly SQLServerDBContext _dbContext;
        public OrderItemService(SQLServerDBContext dbContext)
        {
            _dbContext = dbContext;
        }
        public async Task<List<OrderItem>> GetItemsByOrderIdAsync(int orderId)
        {
            return await _dbContext.OrderItems.
                AsNoTracking()
                .Include(x => x.Product)
                .Where(i => i.OrderId == orderId).ToListAsync();
        }
    }
}
