 using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using EbayClone.Enums;
using EbayClone.Queue;
using EbayClone.Constants;
using EbayClone.dto.common;
using EbayClone.CustomException;

namespace EbayClone.Services.Imp
{
    public class PaymentService : IPaymentService
    {
        private readonly SQLServerDBContext _dbContext;
        private readonly NotificationChannelQueue _notificationQueue;

        public PaymentService(SQLServerDBContext dbContext, NotificationChannelQueue notificationQueue)
        {
            _dbContext = dbContext;
            _notificationQueue = notificationQueue;
        }

        public async Task<List<Payment>> PayFromCartAsync(int buyerId, decimal amount, string method)
        {
            using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                var cart = await _dbContext.Carts.Include(c => c.Items)
                    .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                    .FirstOrDefaultAsync(c => c.BuyerId == buyerId);

                if (cart == null || !cart.Items.Any())
                    throw new AppException(Constants.Fail.FAIL_GET_ITEM);

                var group = cart.Items.GroupBy(i => i.ProductVariant.Product.StoreId);
                var payments = new List<Payment>();

                foreach (var sellerGroup in group)
                {
                    var order = new Order
                    {
                        BuyerId = buyerId,
                        SellerId = sellerGroup.Key,
                        Status = (int)OrderStatus.AwaitingConfirm,
                        CreateAt = DateTime.Now,
                        Date = DateTime.Now,
                        Address = "Hà Nội", // Place holder, should be from request if available
                        Shipprice = 40000,
                        Discout = 0,
                        VoucherApply = "",
                        CommissionFee = 0.15m,
                        EstimatedShipDate = DateTime.Now.AddDays(3),
                        EstimatedArrivalDate = DateTime.Now.AddDays(7)
                    };

                    await _dbContext.Orders.AddAsync(order);
                    await _dbContext.SaveChangesAsync(); // Get OrderId

                    decimal orderAmount = 0;
                    foreach (var item in sellerGroup)
                    {
                        var orderItem = new OrderItem
                        {
                            OrderId = order.Id,
                            ProductId = item.ProductVariant.ProductId,
                            UnitPriceRoot = item.ProductVariant.Price,
                            UnitPrice = item.ProductVariant.Price,
                            ShipFeeRoot = 10000,
                            ShipFee = 5000,
                            Status = 1,
                            ShippingInforId = 1,
                            Quantity = item.Quantity,
                            ProductVariantId = item.ProductVariantId
                        };
                        await _dbContext.OrderItems.AddAsync(orderItem);

                        // Subtract Stock
                        if (item.ProductVariant.Quantity < item.Quantity || item.ProductVariant.Product.StockQuantity < item.Quantity)
                        {
                            throw new AppException(Constants.Fail.INVALID_QUALITY);
                            
                        }
                        item.ProductVariant.Quantity -= item.Quantity;
                        item.ProductVariant.Product.StockQuantity -= item.Quantity;
                        orderAmount += item.ProductVariant.Price * item.Quantity;
                    }

                    order.Amount = orderAmount;
                    order.Total = order.Amount + order.Shipprice - order.Discout * order.Amount;

                    var payment = new Payment
                    {
                        OrderId = order.Id,
                        Amount = order.Total,
                        Method = method,
                        Status = "Success",
                        PaidAt = DateTime.Now
                    };
                    await _dbContext.Payments.AddAsync(payment);
                    payments.Add(payment);

                    // Notifications
                    await _notificationQueue.QueueNotificationAsync(new NotificationMessage
                    {
                        TargetUserIds = new List<int> { buyerId },
                        Title = NotificationTemplates.OrderPlacedBuyerTitle,
                        Content = NotificationTemplates.FormatMessage(NotificationTemplates.OrderPlacedBuyerContent, order.Id, order.Total),
                        SendEmail = true
                    });

                    await _notificationQueue.QueueNotificationAsync(new NotificationMessage
                    {
                        TargetUserIds = new List<int> { order.SellerId },
                        Title = NotificationTemplates.OrderPlacedSellerTitle,
                        Content = NotificationTemplates.FormatMessage(NotificationTemplates.OrderPlacedSellerContent, order.Id, order.Total),
                        SendEmail = true
                    });
                }

                // Clean up cart - mark items as inactive instead of deleting
                foreach (var item in cart.Items)
                {
                    item.isActive = false;
                }

                await _dbContext.SaveChangesAsync();
                await transaction.CommitAsync();

                return payments;
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw;
            }
        }
    }
}
