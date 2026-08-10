using EbayClone.CustomException;
using EbayClone.dto.DisputeManagement.request;
using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class DisputeServiceTests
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
        public async Task CreateDispute_ValidRequest_CreatesDisputeAndUpdatesOrder()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var userId = 1;
            var order = new Order { Id = 1, BuyerId = userId, Status = 3, Total = 500, Address = "Test Address", VoucherApply = "None" }; // Status 3 = Completed
            context.Orders.Add(order);
            await context.SaveChangesAsync();

            var service = new DisputeService(context, new EbayClone.Queue.NotificationChannelQueue());
            var request = new CreateDisputeRequest
            {
                OrderId = 1,
                Reason = "Item damaged",
                Description = "The item arrived with a broken screen.",
                EvidenceImages = new List<string> { "image1.jpg" }
            };

            // Act
            var result = await service.CreateDispute(request, userId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("Pending", result.Status);
            Assert.Equal("Disputing", result.OrderStatus);
            
            var updatedOrder = await context.Orders.FindAsync(1);
            Assert.Equal(4, updatedOrder.Status); // Status 4 = Disputing
            
            var disputeInDb = await context.Disputes.FirstOrDefaultAsync(d => d.OrderId == 1);
            Assert.NotNull(disputeInDb);
            Assert.Equal("Item damaged", disputeInDb.Reason);
        }

        // // [Fact]
        public async Task CreateDispute_OrderNotFound_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new DisputeService(context, new EbayClone.Queue.NotificationChannelQueue());
            var request = new CreateDisputeRequest { OrderId = 999 };

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.CreateDispute(request, 1));
        }

        // // [Fact]
        public async Task CreateDispute_InvalidOrderStatus_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var order = new Order { Id = 1, BuyerId = 1, Status = 0, Address = "Test Address", VoucherApply = "None" }; // Status 0 = Pending/Unpaid
            context.Orders.Add(order);
            await context.SaveChangesAsync();

            var service = new DisputeService(context, new EbayClone.Queue.NotificationChannelQueue());
            var request = new CreateDisputeRequest { OrderId = 1 };

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.CreateDispute(request, 1));
        }

        // // [Fact]
        public async Task CreateDispute_AlreadyExists_ThrowsAppException()
        {
             // Arrange
            using var context = GetInMemoryDbContext();
            var userId = 1;
            var order = new Order { Id = 1, BuyerId = userId, Status = 3, Address = "Test Address", VoucherApply = "None" };
            var existingDispute = new Dispute 
            { 
                OrderId = 1, 
                RaisedById = userId, 
                Reason = "Existing", 
                Description = "Existing", 
                Status = "Pending"
            };
            context.Orders.Add(order);
            context.Disputes.Add(existingDispute);
            await context.SaveChangesAsync();

            var service = new DisputeService(context, new EbayClone.Queue.NotificationChannelQueue());
            var request = new CreateDisputeRequest { OrderId = 1 };

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.CreateDispute(request, userId));
        }
    }
}
