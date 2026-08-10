using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class StatisticServiceTests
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
        public async Task GetGMV_NoOrders_ReturnsZerosForFullTimeline()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new StatisticService(context);
            // From last year to now (at least 13 months potentially)
            var start = DateOnly.FromDateTime(DateTime.Now.AddMonths(-2)); 

            // Act
            var result = await service.GetGMV(start, "month");

            // Assert
            Assert.NotEmpty(result);
            Assert.All(result, val => Assert.Equal(0, val));
        }

        // // [Fact]
        public async Task GetGMV_WithMonthlyOrders_SumsCorrectly()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var now = DateTime.Now;
            var lastMonth = now.AddMonths(-1);
            
            context.Orders.AddRange(new List<Order>
            {
                new Order { Id = 1, Total = 100, Date = lastMonth, SellerId = 1, BuyerId = 2, Address = "", VoucherApply = "", CreateAt = lastMonth },
                new Order { Id = 2, Total = 200, Date = lastMonth, SellerId = 1, BuyerId = 3, Address = "", VoucherApply = "", CreateAt = lastMonth },
                new Order { Id = 3, Total = 500, Date = now, SellerId = 1, BuyerId = 2, Address = "", VoucherApply = "", CreateAt = now }
            });
            await context.SaveChangesAsync();

            var service = new StatisticService(context);
            var start = DateOnly.FromDateTime(lastMonth);

            // Act
            var result = await service.GetGMV(start, "month");

            // Assert
            // result[0] is lastMonth, result[1] is this month
            Assert.True(result.Count >= 2);
            Assert.Equal(300, result[0]);
            Assert.Equal(500, result[1]);
        }

        // // [Fact]
        public async Task GetRepeatPurchaseRate_UsersBuyingInBothMonths_CalculatesRate()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var now = DateTime.Now;
            var preMonth = now.AddMonths(-1);

            context.Orders.AddRange(new List<Order>
            {
                // Month 1: User 10, 11
                new Order { Id = 1, BuyerId = 10, Date = preMonth, SellerId = 1, Address = "", VoucherApply = "", CreateAt = preMonth },
                new Order { Id = 2, BuyerId = 11, Date = preMonth, SellerId = 1, Address = "", VoucherApply = "", CreateAt = preMonth },
                // Month 2: User 10 (Repeat), 12 (New)
                new Order { Id = 3, BuyerId = 10, Date = now, SellerId = 1, Address = "", VoucherApply = "", CreateAt = now },
                new Order { Id = 4, BuyerId = 12, Date = now, SellerId = 1, Address = "", VoucherApply = "", CreateAt = now }
            });
            await context.SaveChangesAsync();

            var service = new StatisticService(context);
            var start = DateOnly.FromDateTime(preMonth);

            // Act
            var result = await service.GetRepeatPurchaseRate(start, "month");

            // Assert
            // Index 0: Month 1 (Rate of repeat from Month 0 - which is 0)
            // Index 1: Month 2 (How many from Month 1 came back?)
            // Month 1 had [10, 11]. Month 2 has [10, 12]. Intersect is [10] (1 user).
            // Rate for Month 2 = IntersectCount / CurrentMonthUserCount = 1 / 2 = 0.5
            Assert.Equal(0, result[0]);
            Assert.Equal(0.5m, result[1]);
        }

        // // [Fact]
        public async Task GetODR_WithFailedOrdersAndDisputes_CalculatesCorrectRate()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var now = DateTime.Now;

            var user = new User { Id = 1, Name = "U", Email = "e", Password = "p", Role = "R", Status = 1, AvatarUrl = "" };
            context.Users.Add(user);

            var o1 = new Order { Status = 3, SellerId = 1, BuyerId = 1, Address = "", VoucherApply = "", CreateAt = now, Date = now }; // Success
            var o2 = new Order { Status = 4, SellerId = 1, BuyerId = 1, Address = "", VoucherApply = "", CreateAt = now, Date = now }; // Defect (Status 4)
            var o3 = new Order { Status = 3, SellerId = 1, BuyerId = 1, Address = "", VoucherApply = "", CreateAt = now, Date = now }; // Defect (Has Dispute)
            var o4 = new Order { Status = 3, SellerId = 1, BuyerId = 1, Address = "", VoucherApply = "", CreateAt = now, Date = now }; // Success
            
            context.Orders.AddRange(o1, o2, o3, o4);
            await context.SaveChangesAsync();

            context.Disputes.Add(new Dispute { OrderId = o3.Id, RaisedById = 1, Reason = "R", Description = "D", Status = "Pending", CreateAt = now });
            await context.SaveChangesAsync();

            var service = new StatisticService(context);
            var start = DateOnly.FromDateTime(now);

            // Act
            var result = await service.GetODR(start, "month");

            // Assert
            // Total = 4. Defects = [o2, o3] = 2. Rate = 2/4 = 0.5
            Assert.Equal(0.5m, result[0]);
        }

        // // [Fact]
        public async Task GetSellerRetentionRate_CalculatesActiveSellersVsTotal()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var now = DateTime.Now;
            var lastMonth = now.AddMonths(-1);

            // Total 3 stores created before this period
            context.Stores.AddRange(new List<Store>
            {
                new Store { Id = 1, Name = "S1", UserId = 11, CreatedAt = lastMonth.AddMonths(-1), AvatarUrl = "", BackGroundUrl = "" },
                new Store { Id = 2, Name = "S2", UserId = 12, CreatedAt = lastMonth.AddMonths(-1), AvatarUrl = "", BackGroundUrl = "" },
                new Store { Id = 3, Name = "S3", UserId = 13, CreatedAt = lastMonth.AddMonths(-1), AvatarUrl = "", BackGroundUrl = "" }
            });
            
            // Only Store 1 and 2 are active this month
            context.Orders.AddRange(new List<Order>
            {
                new Order { Id = 1, SellerId = 1, Date = now, BuyerId = 5, Address = "", VoucherApply = "", CreateAt = now },
                new Order { Id = 2, SellerId = 2, Date = now, BuyerId = 6, Address = "", VoucherApply = "", CreateAt = now }
            });
            await context.SaveChangesAsync();

            var service = new StatisticService(context);
            var start = DateOnly.FromDateTime(now);

            // Act
            var result = await service.GetSellerRetentionRate(start);

            // Assert
            // Active = 2. Total = 3. Rate = 2/3 ≈ 0.666
            Assert.Equal((decimal)2/3, result[0]);
        }

        // // [Fact]
        public async Task GetTakeRate_HandlesMixedCommissionFees_SumsCorrectly()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var now = DateTime.Now;

            context.Orders.AddRange(new List<Order>
            {
                // Total 1000, 5% fee = 50
                new Order { Id = 1, Total = 1000, CommissionFee = 0.05m, Date = now, SellerId = 1, BuyerId = 2, Address = "", VoucherApply = "", CreateAt = now },
                // Total 2000, null fee (default to 0 in logic) = 0
                new Order { Id = 2, Total = 2000, CommissionFee = null, Date = now, SellerId = 1, BuyerId = 2, Address = "", VoucherApply = "", CreateAt = now },
                // Total 500, 10% fee = 50
                new Order { Id = 3, Total = 500, CommissionFee = 0.10m, Date = now, SellerId = 1, BuyerId = 2, Address = "", VoucherApply = "", CreateAt = now }
            });
            await context.SaveChangesAsync();

            var service = new StatisticService(context);
            var start = DateOnly.FromDateTime(now);

            // Act
            var result = await service.GetTakeRate(start, "month");

            // Assert
            // 50 + 0 + 50 = 100
            Assert.Equal(100m, result[0]);
        }
    }
}
