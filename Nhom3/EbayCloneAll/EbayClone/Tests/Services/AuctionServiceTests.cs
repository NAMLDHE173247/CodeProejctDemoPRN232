using EbayClone.CustomException;
using EbayClone.dto.Auction.Request;
using EbayClone.dto.Auction.Response;
using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using Xunit;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class AuctionRowVersionInterceptor : SaveChangesInterceptor
    {
        public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
        {
            var entries = eventData.Context.ChangeTracker.Entries<Auction>()
                .Where(e => e.State == EntityState.Added || e.State == EntityState.Modified);

            foreach (var entry in entries)
            {
                if (entry.Entity.RowVersion == null)
                {
                    entry.Entity.RowVersion = Guid.NewGuid().ToByteArray().Take(8).ToArray();
                }
            }

            return base.SavingChanges(eventData, result);
        }

        public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
        {
            var entries = eventData.Context.ChangeTracker.Entries<Auction>()
                .Where(e => e.State == EntityState.Added || e.State == EntityState.Modified);

            foreach (var entry in entries)
            {
                if (entry.Entity.RowVersion == null)
                {
                    entry.Entity.RowVersion = Guid.NewGuid().ToByteArray().Take(8).ToArray();
                }
            }

            return base.SavingChangesAsync(eventData, result, cancellationToken);
        }
    }

    public class AuctionServiceTests
    {
        private SQLServerDBContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<SQLServerDBContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .AddInterceptors(new AuctionRowVersionInterceptor())
                .Options;
            var mockHttp = new Mock<IHttpContextAccessor>();
            return new SQLServerDBContext(options, mockHttp.Object);
        }

        // // [Fact]
        public async Task CreateAuctionAsync_ValidRequest_CreatesProductAndAuction()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new AuctionService(context);

            var request = new CreateAuctionRequestDto
            {
                Product = new EbayClone.dto.Auction.Request.CreateAuctionProductDto
                {
                    Name = "Test Auction Product",
                    Description = "Description",
                    CategoryId = 1,
                    StoreId = 1,
                    BranchId = 1,
                    Images = "image1.jpg",
                    Weight = 1.0,
                    Tags = "tag1, tag2"
                },
                StartPrice = 100,
                StepPrice = 10,
                StartTime = DateTime.UtcNow.AddMinutes(1),
                EndTime = DateTime.UtcNow.AddDays(1)
            };

            // Act
            var result = await service.CreateAuctionAsync(request);

            // Assert
            Assert.NotNull(result);
            var product = await context.Products.FirstOrDefaultAsync(p => p.Name == "Test Auction Product");
            Assert.NotNull(product);
            Assert.True(product.IsAuction);
            Assert.Equal(100, product.Price); // Default price is start price

            var auction = await context.Auctions.FirstOrDefaultAsync(a => a.ProductId == product.Id);
            Assert.NotNull(auction);
            Assert.Equal(100, auction.StartPrice);
            Assert.Equal(result.StartPrice, auction.StartPrice);
        }

        // // [Fact]
        public async Task GetAuctionByProductIdAsync_ExistingAuction_ReturnsAuction()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var product = new Product { Id = 1, Name = "Prod 1" };
            var auction = new Auction { Id = 1, ProductId = 1, StartPrice = 50, RowVersion = new byte[8] };
            context.Products.Add(product);
            context.Auctions.Add(auction);
            await context.SaveChangesAsync();

            var service = new AuctionService(context);

            // Act
            var result = await service.GetAuctionByProductIdAsync(1);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(50, result.StartPrice);
        }

        // // [Fact]
        public async Task GetAuctionByProductIdAsync_NonExistingAuction_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new AuctionService(context);

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.GetAuctionByProductIdAsync(999));
        }

        // // [Fact]
        public async Task GetTopBiddersByProductIdAsync_HasBidders_ReturnsTop3()
        {
             // Arrange
            using var context = GetInMemoryDbContext();
            var product = new Product { Id = 1, Name = "Prod 1", CategoryId = 1, StoreId = 1, BranchId = 1 };
            var auction = new Auction { Id = 1, ProductId = 1, StartPrice = 50, RowVersion = new byte[8] };
            var user1 = new User { Id = 1, Name = "User 1", Email = "u1@e.com", Password = "123", Role = "User", AvatarUrl = "" };
            var user2 = new User { Id = 2, Name = "User 2", Email = "u2@e.com", Password = "123", Role = "User", AvatarUrl = "" };
            var user3 = new User { Id = 3, Name = "User 3", Email = "u3@e.com", Password = "123", Role = "User", AvatarUrl = "" };
            var user4 = new User { Id = 4, Name = "User 4", Email = "u4@e.com", Password = "123", Role = "User", AvatarUrl = "" };

            // Bids out of order
            var bids = new List<AuctionBid>
            {
                new AuctionBid { Id = 1, AuctionId = 1, UserId = 1, BidAmount = 100, User = user1 },
                new AuctionBid { Id = 2, AuctionId = 1, UserId = 2, BidAmount = 200, User = user2 },
                new AuctionBid { Id = 3, AuctionId = 1, UserId = 3, BidAmount = 150, User = user3 },
                new AuctionBid { Id = 4, AuctionId = 1, UserId = 4, BidAmount = 50,  User = user4 }
            };

            context.Products.Add(product);
            context.Auctions.Add(auction);
            context.Users.AddRange(user1, user2, user3, user4);
            context.AuctionBids.AddRange(bids);
            await context.SaveChangesAsync();

            var service = new AuctionService(context);

            // Act
            var result = await service.GetTopBiddersByProductIdAsync(1);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(3, result.Count);
            Assert.Equal(200, result[0].HighestBid); // User 2
            Assert.Equal(150, result[1].HighestBid); // User 3
            Assert.Equal(100, result[2].HighestBid); // User 1
        }

        // // [Fact]
        public async Task PlaceBidAsync_ValidBid_AddsBidAndUpdatesAuction()
        {
             // Arrange
            using var context = GetInMemoryDbContext();
            var testTime = DateTime.UtcNow;
            var auction = new Auction 
            { 
                Id = 1, 
                StartPrice = 50, 
                CurrentPrice = 50, 
                StepPrice = 10,
                StartTime = testTime.AddMinutes(-10),
                EndTime = testTime.AddMinutes(10),
                Status = EbayClone.Model.AuctionStatus.Active,
                RowVersion = new byte[8]
            };
            var user = new User { Id = 1, Name = "Bidder", Email = "b@e.com", Password = "123", Role = "User", AvatarUrl = "" };
            
            context.Auctions.Add(auction);
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var request = new BidRequestDto { AuctionId = 1, BidAmount = 60 };
            var service = new AuctionService(context);

            // Act
            var result = await service.PlaceBidAsync(1, request);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(60, result.BidAmount);
            
            var updatedAuction = await context.Auctions.FindAsync(1);
            Assert.Equal(60, updatedAuction.CurrentPrice);
            Assert.Equal(1, updatedAuction.WinnerId);

            var bid = await context.AuctionBids.FirstOrDefaultAsync();
            Assert.NotNull(bid);
            Assert.Equal(60, bid.BidAmount);
        }

        // // [Fact]
        public async Task PlaceBidAsync_BidTooLow_ThrowsAppException()
        {
             // Arrange
            using var context = GetInMemoryDbContext();
            var testTime = DateTime.UtcNow;
            var auction = new Auction 
            { 
                Id = 1, 
                StartPrice = 50, 
                CurrentPrice = 100, 
                StepPrice = 10,
                StartTime = testTime.AddMinutes(-10),
                EndTime = testTime.AddMinutes(10),
                Status = EbayClone.Model.AuctionStatus.Active,
                RowVersion = new byte[8]
            };
            
            context.Auctions.Add(auction);
            await context.SaveChangesAsync();

            var request = new BidRequestDto { AuctionId = 1, BidAmount = 105 }; // Needs to be at least 110
            var service = new AuctionService(context);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<AppException>(() => service.PlaceBidAsync(1, request));
            Assert.Equal(EbayClone.Constants.Fail.BID_TOO_LOW.Message, ex.Message);
        }

        // // [Fact]
        public async Task GetAdminAuctionsAsync_ReturnsMappedDto()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var category = new Category { Id = 1, Name = "Cat 1" };
            var user = new User { Id = 1, Name = "Seller", Email = "s@e.com", Password = "123", Role = "Seller", AvatarUrl = "" };
            var store = new Store { Id = 1, UserId = 1, User = user, Name = "S", AvatarUrl = "", BackGroundUrl = "" };
            var product = new Product { Id = 1, Name = "Prod 1", Category = category, Store = store, CategoryId = 1, StoreId = 1, BranchId = 1 };
            var auction = new Auction { Id = 1, Product = product, RowVersion = new byte[8] };

            context.Categories.Add(category);
            context.Users.Add(user);
            context.Stores.Add(store);
            context.Products.Add(product);
            context.Auctions.Add(auction);
            await context.SaveChangesAsync();

            var service = new AuctionService(context);

            // Act
            var result = await service.GetAdminAuctionsAsync();

            // Assert
            Assert.NotNull(result);
            Assert.Single(result);
            Assert.Equal("Prod 1", result[0].ProductName);
            Assert.Equal("Seller", result[0].SellerName);
            Assert.Equal("Cat 1", result[0].CategoryName);
        }

        // // [Fact]
        public async Task SuspendAuctionAsync_ValidAuction_SetsStatusAndProductFlag()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var product = new Product { Id = 1, Name = "Prod 1", CategoryId = 1, StoreId = 1, BranchId = 1, ApprovalStatus = 1, IsVisible = true };
            var auction = new Auction { Id = 1, Product = product, Status = EbayClone.Model.AuctionStatus.Active, RowVersion = new byte[8] };
            
            context.Products.Add(product);
            context.Auctions.Add(auction);
            await context.SaveChangesAsync();

            var service = new AuctionService(context);

            // Act
            var result = await service.SuspendAuctionAsync(1, "Violation");

            // Assert
            Assert.True(result);
            
            var updatedAuction = await context.Auctions.Include(a => a.Product).FirstAsync();
            Assert.Equal(EbayClone.Model.AuctionStatus.Cancelled, updatedAuction.Status);
            Assert.Equal(3, updatedAuction.Product.ApprovalStatus);
            Assert.False(updatedAuction.Product.IsVisible);
            Assert.Equal("Violation", updatedAuction.Product.RejectReason);
        }

        // // [Fact]
        public async Task CancelBidByProductIdAsync_HasBids_RemovesBidAndRecalculatesPrice()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var auction = new Auction { Id = 1, ProductId = 1, StartPrice = 50, Status = EbayClone.Model.AuctionStatus.Active, RowVersion = new byte[8] };
            var bid1 = new AuctionBid { Id = 1, AuctionId = 1, UserId = 2, BidAmount = 60 };
            var bid2 = new AuctionBid { Id = 2, AuctionId = 1, UserId = 1, BidAmount = 70 }; // User 1's bid
            
            context.Auctions.Add(auction);
            context.AuctionBids.AddRange(bid1, bid2);
            await context.SaveChangesAsync();

            var service = new AuctionService(context);

            // Act
            var result = await service.CancelBidByProductIdAsync(1, 1);

            // Assert
            Assert.True(result);
            
            var updatedAuction = await context.Auctions.FindAsync(1);
            Assert.Equal(60, updatedAuction.CurrentPrice); // Falls back to bid1's amount
            Assert.Equal(2, updatedAuction.WinnerId);

            var remainingBids = await context.AuctionBids.ToListAsync();
            Assert.Single(remainingBids);
            Assert.Equal(2, remainingBids[0].UserId);
        }
    }
}
