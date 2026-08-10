using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.Checkout.response;
using EbayClone.dto.common;
using EbayClone.Enums;
using EbayClone.Model;
using EbayClone.Queue;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class CheckoutService : ICheckoutService
    {
        private readonly SQLServerDBContext _dbContext;
        private readonly NotificationChannelQueue _notificationQueue;

        public CheckoutService(SQLServerDBContext dbContext, NotificationChannelQueue notificationQueue)
        {
            _dbContext = dbContext;
            _notificationQueue = notificationQueue;
        }

        public async Task<CheckoutSummaryDto> CheckoutAsync(int buyerId)
        {
            var cart = await _dbContext.Carts.Include(c => c.Items.Where(c => c.isActive == true))
                .ThenInclude(i => i.ProductVariant)
                .ThenInclude(v => v.Product)
                .ThenInclude(p => p.Store)
                .FirstOrDefaultAsync(c => c.BuyerId == buyerId);

            if (cart == null || !cart.Items.Any())
                return new CheckoutSummaryDto();

            var summary = new CheckoutSummaryDto();
            var groupedItems = cart.Items.GroupBy(i => i.ProductVariant.Product.StoreId);

            foreach (var storeGroup in groupedItems)
            {
                var storeFirstItem = storeGroup.First().ProductVariant.Product;
                var storeSummary = new CheckoutStoreSummaryDto
                {
                    StoreId = storeGroup.Key,
                    StoreName = storeFirstItem.Store?.Name ?? "Store " + storeGroup.Key,
                    ShippingFee = 40000, 
                    Discount = 0,
                    Items = storeGroup.Select(item => new CheckoutItemSummaryDto
                    {
                        ProductId = item.ProductVariant.ProductId,
                        ProductVariantId = item.ProductVariantId,
                        ProductName = item.ProductVariant.Product.Name,
                        VariantName = item.ProductVariant.Name,
                        Image = item.ProductVariant.Product.Images,
                        UnitPrice = item.ProductVariant.Price,
                        Quantity = item.Quantity,
                        Subtotal = item.ProductVariant.Price * item.Quantity
                    }).ToList()
                };

                storeSummary.Subtotal = storeSummary.Items.Sum(i => i.Subtotal);
                storeSummary.Total = storeSummary.Subtotal + storeSummary.ShippingFee - storeSummary.Discount;
                
                summary.Stores.Add(storeSummary);
            }

            summary.GrandTotal = summary.Stores.Sum(s => s.Total);
            return summary;
        }


    }
}

