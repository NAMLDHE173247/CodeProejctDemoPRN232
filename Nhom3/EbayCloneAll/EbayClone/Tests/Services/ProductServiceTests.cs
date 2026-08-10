using EbayClone.CustomException;
using EbayClone.dto.ProductManagement.Request;
using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using EbayClone.Services.Background;
using Xunit;
using Moq;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using StackExchange.Redis;
using EbayClone.Options;
using EbayClone.Services.Interface;
using EbayClone.Services;
using Microsoft.AspNetCore.Http;

namespace Tests.Services
{
    public class ProductServiceTests
    {
        private SQLServerDBContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<SQLServerDBContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            var mockHttp = new Mock<IHttpContextAccessor>();
            return new SQLServerDBContext(options, mockHttp.Object);
        }

        private ProductService GetService(SQLServerDBContext context)
        {
            var moderationQueue = new ProductModerationQueue();
            var mockRedisConnection = new Mock<IConnectionMultiplexer>();
            var mockRedisDb = new Mock<IDatabase>();
            mockRedisConnection.Setup(m => m.GetDatabase(It.IsAny<int>(), It.IsAny<object>())).Returns(mockRedisDb.Object);
            
            var mockMemoryCache = new Mock<IMemoryCache>();
            var mockElasticClient = new Mock<Nest.IElasticClient>();
            var elasticService = new ElasticsearchService(mockElasticClient.Object);
            
            var mockServiceProvider = new Mock<IServiceProvider>();
            var recommendationService = new RecommendationService(mockServiceProvider.Object);
            
            var mockTrackingService = new Mock<ITrackingService>();
            var trackingOptions = Options.Create(new TrackingOptions { TrendingWindowDays = 7 });

            return new ProductService(
                context, 
                moderationQueue, 
                mockRedisConnection.Object, 
                mockMemoryCache.Object, 
                elasticService, 
                recommendationService, 
                mockTrackingService.Object, 
                trackingOptions);
        }

        // // [Fact]
        public async Task GetProduct_ExistingId_ReturnsProduct()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var product = new Product { Id = 1, Name = "Test Product", CategoryId = 1, StoreId = 1, BranchId = 1, CreatedAt = DateTime.Now };
            context.Products.Add(product);
            context.SaveChanges();

            var service = GetService(context);

            // Act
            var result = await service.GetProductAsync(1);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(1, result.Id);
            Assert.Equal("Test Product", result.Name);
        }

        // // [Fact]
        public async Task GetProduct_NonExistingId_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = GetService(context);

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.GetProductAsync(999));
        }

        // // [Fact]
        public async Task GetProducts_FilterByKeyword_ReturnsFilteredList()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            context.Products.AddRange(new List<Product>
            {
                new Product { Id = 1, Name = "Apple iPhone", Tags = "phone", CategoryId = 1, StoreId = 1, BranchId = 1, CreatedAt = DateTime.Now },
                new Product { Id = 2, Name = "Samsung Galaxy", Tags = "phone", CategoryId = 1, StoreId = 1, BranchId = 1, CreatedAt = DateTime.Now },
                new Product { Id = 3, Name = "Laptop Dell", Tags = "computer", CategoryId = 1, StoreId = 1, BranchId = 1, CreatedAt = DateTime.Now }
            });
            context.SaveChanges();

            var service = GetService(context);
            var searchDto = new ProductSearchDto { Keyword = "iPhone" };

            // Act
            var result = await service.GetProductsAsync(searchDto);

            // Assert
            Assert.Single(result);
            Assert.Equal("Apple iPhone", result[0].Name);
        }

        // // [Fact]
        public async Task GetProducts_FilterByPriceRange_ReturnsFilteredList()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            context.Products.AddRange(new List<Product>
            {
                new Product { Id = 1, Name = "Cheap", Price = 10, CategoryId = 1, StoreId = 1, BranchId = 1, CreatedAt = DateTime.Now },
                new Product { Id = 2, Name = "Mid", Price = 50, CategoryId = 1, StoreId = 1, BranchId = 1, CreatedAt = DateTime.Now },
                new Product { Id = 3, Name = "Expensive", Price = 100, CategoryId = 1, StoreId = 1, BranchId = 1, CreatedAt = DateTime.Now }
            });
            context.SaveChanges();

            var service = GetService(context);
            var searchDto = new ProductSearchDto { MinPrice = 40, MaxPrice = 60 };

            // Act
            var result = await service.GetProductsAsync(searchDto);

            // Assert
            Assert.Single(result);
            Assert.Equal("Mid", result[0].Name);
        }

        // // [Fact]
        public async Task GetProducts_InvalidPriceRange_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = GetService(context);
            var searchDto = new ProductSearchDto { MinPrice = 100, MaxPrice = 50 };

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.GetProductsAsync(searchDto));
        }

        // // [Fact]
        public async Task GetLowReputationProducts_AboveThreshold_ReturnsProducts()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var store = new Store 
            { 
                Id = 1, 
                Name = "Store 1", 
                UserId = 1, 
                AvatarUrl = "avatar.jpg", 
                BackGroundUrl = "bg.jpg" 
            };
            context.Stores.Add(store);

            var product = new Product 
            { 
                Id = 1, 
                Name = "Product 1", 
                StoreId = 1,
                CategoryId = 1,
                BranchId = 1,
                Price = 100,
                StockQuantity = 10,
                Weight = 1.0,
                ReputationActions = new List<ReputationAction> 
                { 
                    new ReputationAction 
                    { 
                        Id = 1, 
                        ScoreChange = 5, 
                        Action = "Test Action", 
                        Reason = "Test Reason" 
                    } 
                } 
            };
            context.Products.Add(product);
            context.SaveChanges();

            var service = GetService(context);

            // Act
            var result = await service.GetLowReputationProductsAsync();

            // Assert
            Assert.Single(result);
            Assert.Equal("Product 1", result[0].Name);
            Assert.Equal(5, result[0].Reputation);
        }
    }
}

