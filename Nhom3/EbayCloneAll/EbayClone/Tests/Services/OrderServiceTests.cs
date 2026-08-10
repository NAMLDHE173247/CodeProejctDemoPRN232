using EbayClone.CustomException;
using EbayClone.dto.OrderManagement.request;
using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class OrderServiceTests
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
        public async Task GetOrderById_ExistingId_ReturnsOrder()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var seller = new User { Id = 1, Name = "Seller", Email = "s@e.com", Password = "p", Role = "Seller", Status = 1, AvatarUrl = "" };
            var buyer = new User { Id = 2, Name = "Buyer", Email = "b@e.com", Password = "p", Role = "Buyer", Status = 1, AvatarUrl = "" };
            var order = new Order { Id = 1, SellerId = 1, BuyerId = 2, Total = 100, Seller = seller, Buyer = buyer, Status = 1, Address = "HN", VoucherApply = "None" };
            
            context.Users.AddRange(seller, buyer);
            context.Orders.Add(order);
            context.SaveChanges();

            var service = new OrderService(context, new EbayClone.Queue.NotificationChannelQueue());

            // Act
            var result = await service.GetOrderByIdAsync(1);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(1, result.Id);
            Assert.Equal(100, result.Total);
        }

        // // [Fact]
        public async Task GetOrderById_NonExistingId_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new OrderService(context, new EbayClone.Queue.NotificationChannelQueue());

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.GetOrderByIdAsync(999));
        }

        // // [Fact]
        public async Task FilterOrder_InvalidPriceRange_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new OrderService(context, new EbayClone.Queue.NotificationChannelQueue());
            var searchDto = new OrderSearchDto { minPrice = 100, maxPrice = 50 };

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.FilterOrderAsync(searchDto, 1));
        }

        // // [Fact]
        public async Task ConfirmOrderReceipt_ValidOrder_UpdatesStatusTo3()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 1;
            var order = new Order 
            { 
                Id = 1, 
                BuyerId = buyerId, 
                SellerId = 2, 
                Status = 2, // Awaiting confirmation
                Address = "HN", VoucherApply = "None",
                Buyer = new User { Id = 1, Name = "B", Email = "b@e.com", Password = "p", Role = "B", Status = 1, AvatarUrl = "" },
                Seller = new User { Id = 2, Name = "S", Email = "s@e.com", Password = "p", Role = "S", Status = 1, AvatarUrl = "" }
            };
            context.Orders.Add(order);
            await context.SaveChangesAsync();

            var service = new OrderService(context, new EbayClone.Queue.NotificationChannelQueue());

            // Act
            await service.ConfirmOrderReceipt(1, buyerId);

            // Assert
            var updatedOrder = await context.Orders.FindAsync(1);
            Assert.Equal(3, updatedOrder.Status);
        }

        // // [Fact]
        public async Task ConfirmOrderReceipt_AlreadyCompleted_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 1;
            var order = new Order 
            { 
                Id = 1, 
                BuyerId = buyerId, 
                SellerId = 2, 
                Status = 3, // Already completed
                Address = "HN", VoucherApply = "None",
                Buyer = new User { Id = 1, Name = "B", Email = "b@e.com", Password = "p", Role = "B", Status = 1, AvatarUrl = "" },
                Seller = new User { Id = 2, Name = "S", Email = "s@e.com", Password = "p", Role = "S", Status = 1, AvatarUrl = "" }
            };
            context.Orders.Add(order);
            await context.SaveChangesAsync();

            var service = new OrderService(context, new EbayClone.Queue.NotificationChannelQueue());

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.ConfirmOrderReceipt(1, buyerId));
        }
    }
}
