using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class OrderItemServiceTests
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
        public async Task GetItemsByOrderIdAsync_ExistingOrder_ReturnsOrderItems()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var orderId = 1;
            var order = new Order { Id = orderId, BuyerId = 1, SellerId = 1, Address = "", VoucherApply = "" };
            var store = new Store { Id = 1, Name = "S", UserId = 11, AvatarUrl = "", BackGroundUrl = "" };
            var product = new Product { Id = 1, Name = "Test Product", StoreId = 1, CategoryId = 1, BranchId = 1, Price = 100, StockQuantity = 10, Description = "D" };
            var shippingInfor = new ShippingInfor { Id = 1, Carrier = "Standard", TrackingNumber = "123", ShipperImage = "" };
            
            var item1 = new OrderItem 
            { 
                Id = 1, 
                OrderId = orderId, 
                ProductId = 1, 
                Product = product, 
                Quantity = 1, 
                ShippingInforId = 1,
                ShippingInfor = shippingInfor
            };
            var item2 = new OrderItem 
            { 
                Id = 2, 
                OrderId = orderId, 
                ProductId = 1, 
                Product = product, 
                Quantity = 2, 
                ShippingInforId = 1,
                ShippingInfor = shippingInfor
            };
            
            context.Orders.Add(order);
            context.Stores.Add(store);
            context.Products.Add(product);
            context.ShippingInfors.Add(shippingInfor);
            context.OrderItems.AddRange(item1, item2);
            await context.SaveChangesAsync();

            var service = new OrderItemService(context);

            // Act
            var result = await service.GetItemsByOrderIdAsync(orderId);

            // Assert
            Assert.Equal(2, result.Count);
            Assert.All(result, item => Assert.Equal(orderId, item.OrderId));
            Assert.All(result, item => Assert.NotNull(item.Product));
            Assert.Equal("Test Product", result[0].Product.Name);
        }

        // // [Fact]
        public async Task GetItemsByOrderIdAsync_NonExistentOrder_ReturnsEmptyList()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new OrderItemService(context);

            // Act
            var result = await service.GetItemsByOrderIdAsync(999);

            // Assert
            Assert.Empty(result);
        }
    }
}
