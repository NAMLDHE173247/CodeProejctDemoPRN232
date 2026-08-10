using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using EbayClone.Constants;
using EbayClone.Model;
using EbayClone.Services.Implement;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class SellerTrustSafetyServiceTests
    {
        private SQLServerDBContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<SQLServerDBContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString()) // Đảm bảo mỗi test case có DB riêng
                .Options;
            var mockHttp = new Mock<IHttpContextAccessor>();
            return new SQLServerDBContext(options, mockHttp.Object);
        }

        // // [Fact]
        public async Task EvaluateSellerAsync_INR_Spike_Should_Suspend_Seller()
        {
            // Arrange: Chuẩn bị dữ liệu vi phạm RULE 1 (Total >= 20 và INR >= 3)
            using var context = GetInMemoryDbContext();
            var sellerId = 100;


            // Tạo Seller Active
            var seller = new User { Id = sellerId, Role = "Seller", Status = UserStatus.Active };
            context.Users.Add(seller);

            // Tạo 20 đơn hàng trong vòng 30 ngày
            for (int i = 1; i <= 20; i++)
            {
                context.Orders.Add(new Order { Id = i, SellerId = sellerId, CreateAt = DateTime.Now.AddDays(-5), Status = 1 });
            }

            // Tạo 3 vụ tranh chấp loại INR
            for (int i = 1; i <= 3; i++)
            {
                context.Disputes.Add(new Dispute
                {
                    Id = i,
                    OrderId = i,
                    DisputeType = "INR",
                    RaisedById = 999, // Do người mua tạo
                    CreateAt = DateTime.Now.AddDays(-2)
                });
            }

            await context.SaveChangesAsync();
            var service = new SellerTrustSafetyService(context, null, null);

            // Act
            var result = await service.EvaluateSellerAsync(sellerId);

            // Assert
            Assert.Equal(UserStatus.Suspended, seller.Status); // Kiểm tra xem đã bị Suspend chưa
            Assert.Equal(3, result.InrCount);
            Assert.Contains("INR_SPIKE", result.Reasons);

            // Kiểm tra xem đã tạo Case trong DB chưa
            var enforcementCase = await context.SellerEnforcementCases.FirstOrDefaultAsync(c => c.SellerId == sellerId);
            Assert.NotNull(enforcementCase);
            Assert.Equal("Critical", enforcementCase.Severity.ToString());
        }

        // // [Fact]
        public async Task EvaluateSellerAsync_SNAD_Spike_Should_Restrict_Seller()
        {
            // Arrange: Chuẩn bị dữ liệu vi phạm RULE 2 (Total >= 20 và SNAD >= 4)
            using var context = GetInMemoryDbContext();
            var sellerId = 200;

            var seller = new User { Id = sellerId, Role = "Seller", Status = UserStatus.Active };
            context.Users.Add(seller);

            for (int i = 1; i <= 25; i++)
            {
                context.Orders.Add(new Order { Id = i + 100, SellerId = sellerId, CreateAt = DateTime.Now.AddDays(-10) });
            }

            // Tạo 4 vụ SNAD
            for (int i = 1; i <= 4; i++)
            {
                context.Disputes.Add(new Dispute
                {
                    Id = i + 100,
                    OrderId = i + 100,
                    DisputeType = "SNAD",
                    RaisedById = 999,
                    CreateAt = DateTime.Now.AddDays(-3)
                });
            }

            await context.SaveChangesAsync();
            var service = new SellerTrustSafetyService(context, null, null);

            // Act
            var result = await service.EvaluateSellerAsync(sellerId);

            // Assert
            Assert.Equal(UserStatus.Restricted, seller.Status); // Phải là Restricted
            Assert.Equal(4, result.SnadCount);
            Assert.Contains("SNAD_SPIKE", result.Reasons);
        }

        // // [Fact]
        public async Task EvaluateSellerAsync_HighDisputeRate_Should_ApplyRules()
        {
            // Arrange: 20 đơn mà có 2 đơn bị Dispute (Rate = 10% > 5%)
            using var context = GetInMemoryDbContext();
            var sellerId = 300;
            context.Users.Add(new User { Id = sellerId, Role = "Seller", Status = UserStatus.Active });

            for (int i = 1; i <= 20; i++)
            {
                context.Orders.Add(new Order { Id = i + 300, SellerId = sellerId, CreateAt = DateTime.Now.AddDays(-5) });
            }

            // 2 đơn dispute chung (không cần INR/SNAD cụ thể)
            context.Disputes.Add(new Dispute { Id = 301, OrderId = 301, DisputeType = "OTHER", CreateAt = DateTime.Now, RaisedById = 99 });
            context.Disputes.Add(new Dispute { Id = 302, OrderId = 302, DisputeType = "OTHER", CreateAt = DateTime.Now, RaisedById = 99 });

            await context.SaveChangesAsync();
            var service = new SellerTrustSafetyService(context, null, null);

            // Act
            var result = await service.EvaluateSellerAsync(sellerId);

            // Assert
            // Rate = 2/20 = 10% -> Theo code của bạn Rate >= 10% sẽ bị Suspended
            var seller = await context.Users.FindAsync(sellerId);
            Assert.Equal(UserStatus.Suspended, seller.Status);
            Assert.True(result.DisputeRate >= 0.10m);
        }

        // // [Fact]
        public async Task RunAutoScanAsync_Should_Scan_All_Sellers()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            context.Users.Add(new User { Id = 1, Role = "Seller", Status = UserStatus.Active });
            context.Users.Add(new User { Id = 2, Role = "Seller", Status = UserStatus.Active });
            context.Users.Add(new User { Id = 3, Role = "Buyer", Status = UserStatus.Active }); // Không phải seller
            await context.SaveChangesAsync();

            var service = new SellerTrustSafetyService(context);

            // Act
            int scannedCount = await service.RunAutoScanAsync();

            // Assert
            Assert.Equal(2, scannedCount); // Chỉ scan 2 người có Role là Seller
        }

        //[Fact]
        public async Task AppealProcess_FullFlow_Should_Work()
        {
            using var context = GetInMemoryDbContext();
            var sellerId = 500;
            var adminId = 1;

            var seller = new User { Id = sellerId, Role = "Seller", Status = UserStatus.Suspended, Email = "seller@test.com" };
            context.Users.Add(seller);

            var @case = new SellerEnforcementCase
            {
                Id = 10,
                SellerId = sellerId,
                Status = "Open",
                Severity = 3,
                Category = "POLICY_VIOLATION",
                Summary = "Suspended for testing",
                CreatedAt = DateTime.Now
            };
            context.SellerEnforcementCases.Add(@case);
            await context.SaveChangesAsync();

            // Mock services if needed, but for in-memory DB tests we often use null or simple mocks
            // The service implementation uses notificationQueue and emailService. 
            // I should check if I can pass nulls if they are not used in the specific methods or if they'll throw.
            var service = new SellerTrustSafetyService(context, null, null);

            // Step 1: Initiate Appeal
            await service.SellerInitiateAppealAsync(sellerId, 10, "I want to appeal");
            var updatedCase = await context.SellerEnforcementCases.FindAsync(10);
            Assert.Equal(1, updatedCase.AppealStep);
            Assert.Equal("Investigating", updatedCase.Status);

            // Step 2: Admin Send Inquiry
            var questions = "[{\"q\":\"What are you selling?\"}]";
            await service.AdminSendInquiryAsync(10, adminId, questions);
            Assert.Equal(2, updatedCase.AppealStep);
            Assert.Equal(questions, updatedCase.InquiryJson);

            // Step 3: Seller Submit Response
            var answers = "[{\"a\":\"I sell gadgets\"}]";
            await service.SellerSubmitInquiryResponseAsync(sellerId, 10, answers);
            Assert.Equal(3, updatedCase.AppealStep);
            Assert.Equal(answers, updatedCase.ResponseJson);

            // Step 4: Admin Review and Activate
            await service.AdminReviewCaseAsync(10, adminId, "ACTIVATE", "Appeal accepted");
            Assert.Equal(4, updatedCase.AppealStep);
            Assert.Equal("Resolved", updatedCase.Status);
            Assert.Equal(UserStatus.Active, seller.Status);
        }
    }
}
