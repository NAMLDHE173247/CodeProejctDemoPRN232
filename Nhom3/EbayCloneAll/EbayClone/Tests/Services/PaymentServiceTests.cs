using EbayClone.Model;
using EbayClone.Services.Imp;
using EbayClone.Queue;
using EbayClone.Enums;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class PaymentServiceTests
    {
        private SQLServerDBContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<SQLServerDBContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            var mockHttp = new Mock<IHttpContextAccessor>();
            return new SQLServerDBContext(options, mockHttp.Object);
        }

        private NotificationChannelQueue GetMockNotificationQueue()
        {
            return new NotificationChannelQueue();
        }

        // // [Fact]
        public async Task PayAsync_ValidOrder_CreatesPaymentAndUpdatesOrderStatus()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var orderId = 1;
            var buyerId = 1;
            var amount = 100m;
            var order = new Order { Id = orderId, BuyerId = buyerId, Total = amount, Status = (int)OrderStatus.PendingPayment, Address = "Hà Nội", VoucherApply = "EBay"};
            context.Orders.Add(order);
            await context.SaveChangesAsync();

            var service = new PaymentService(context, GetMockNotificationQueue());

            // Act
            var result = await service.PayFromCartAsync(buyerId, amount, "CreditCard");

            // Assert
            Assert.NotNull(result);
            
            var updatedOrder = await context.Orders.FindAsync(orderId);
            Assert.Equal((int)OrderStatus.AwaitingConfirm, updatedOrder.Status);
        }

        // // [Fact]
        public async Task PayAsync_WrongAmount_ReturnsNull()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var order = new Order { Id = 1, BuyerId = 1, Total = 100, Status = (int)OrderStatus.PendingPayment, Address = "Hà Nội", VoucherApply = "EBay" };
            context.Orders.Add(order);
            await context.SaveChangesAsync();

            var service = new PaymentService(context, GetMockNotificationQueue());

            // Act
            var result = await service.PayFromCartAsync(1, 50m, "CreditCard");

            // Assert
            Assert.Null(result);
        }

        // // [Fact]
        public async Task PayFromCartAsync_ValidCart_CreatesOrdersAndReducesStock()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 1;
            
            var store = new Store { Id = 1, Name = "S", UserId = 11, AvatarUrl = "", BackGroundUrl = "" };
            var product = new Product { Id = 1, Name = "P", StoreId = 1, CategoryId = 1, BranchId = 1, Price = 100, StockQuantity = 10, Description = "D" };
            var variant = new ProductVariant { Id = 1, ProductId = 1, Name = "V", Price = 100, Quantity = 10 };
            var cart = new Cart { Id = 1, BuyerId = buyerId };
            var cartItem = new CartItem { Id = 1, CartId = 1, ProductVariantId = 1, ProductVariant = variant, Quantity = 2 };

            context.Stores.Add(store);
            context.Products.Add(product);
            context.ProductVariants.Add(variant);
            context.Carts.Add(cart);
            context.CartItems.Add(cartItem);
            await context.SaveChangesAsync();

            var service = new PaymentService(context, GetMockNotificationQueue());

            // Act
            var result = await service.PayFromCartAsync(buyerId, 200m, "CreditCard");

            // Assert
            Assert.NotEmpty(result);
            Assert.Equal(200m, result[0].Amount);

            var order = await context.Orders.Include(o => o.OrderItems).FirstOrDefaultAsync(o => o.BuyerId == buyerId);
            Assert.NotNull(order);
            Assert.Single(order.OrderItems);
            Assert.Equal(2, order.OrderItems.First().Quantity);

            var updatedVariant = await context.ProductVariants.FindAsync(1);
            Assert.Equal(8, updatedVariant.Quantity);

            Assert.False(await context.Carts.AnyAsync(c => c.BuyerId == buyerId));
        }
    }
}
