using EbayClone.Model;
using EbayClone.Services.Imp;
using EbayClone.dto.Checkout.response;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class CheckoutServiceTests
    {
        private SQLServerDBContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<SQLServerDBContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            var mockHttp = new Mock<IHttpContextAccessor>();
            return new SQLServerDBContext(options, mockHttp.Object);
        }

        // // [Fact]
        public async Task CheckoutAsync_ValidCart_ReturnsSummary()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 1;

            var store1 = new Store { Id = 1, Name = "Store 1", UserId = 11, AvatarUrl = "", BackGroundUrl = "" };
            var store2 = new Store { Id = 2, Name = "Store 2", UserId = 12, AvatarUrl = "", BackGroundUrl = "" };
            context.Stores.AddRange(store1, store2);

            var product1 = new Product { Id = 1, Name = "P1", StoreId = 1, CategoryId = 1, BranchId = 1, Price = 100, StockQuantity = 10, Description = "D1" };
            var product2 = new Product { Id = 2, Name = "P2", StoreId = 2, CategoryId = 1, BranchId = 1, Price = 200, StockQuantity = 20, Description = "D2" };
            context.Products.AddRange(product1, product2);

            var variant1 = new ProductVariant { Id = 1, ProductId = 1, Name = "V1", Price = 100, Quantity = 10 };
            var variant2 = new ProductVariant { Id = 2, ProductId = 2, Name = "V2", Price = 200, Quantity = 20 };
            context.ProductVariants.AddRange(variant1, variant2);

            var cart = new Cart { Id = 1, BuyerId = buyerId };
            var cartItem1 = new CartItem { Id = 1, CartId = 1, ProductVariantId = 1, ProductVariant = variant1, Quantity = 2 };
            var cartItem2 = new CartItem { Id = 2, CartId = 1, ProductVariantId = 2, ProductVariant = variant2, Quantity = 3 };
            context.Carts.Add(cart);
            context.CartItems.AddRange(cartItem1, cartItem2);

            await context.SaveChangesAsync();

            var service = new CheckoutService(context, new EbayClone.Queue.NotificationChannelQueue());

            // Act
            var result = await service.CheckoutAsync(buyerId);

            // Assert
            Assert.Equal(2, result.Stores.Count);

            var storeSummary1 = result.Stores.FirstOrDefault(s => s.StoreId == 1);
            Assert.NotNull(storeSummary1);
            Assert.Equal(200, storeSummary1.Subtotal);

            var storeSummary2 = result.Stores.FirstOrDefault(s => s.StoreId == 2);
            Assert.NotNull(storeSummary2);
            Assert.Equal(600, storeSummary2.Subtotal);
            
            Assert.Equal(storeSummary1.Total + storeSummary2.Total, result.GrandTotal);
        }

        // // [Fact]
        public async Task CheckoutAsync_EmptyCart_ReturnsEmptySummary()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 1;
            var service = new CheckoutService(context, new EbayClone.Queue.NotificationChannelQueue());

            // Act
            var result = await service.CheckoutAsync(buyerId);

            // Assert
            Assert.Empty(result.Stores);
            Assert.Equal(0, result.GrandTotal);
        }
    }
}
