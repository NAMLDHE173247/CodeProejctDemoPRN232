using EbayClone.dto.feedback;
using EbayClone.dto.Feedback.request;
using EbayClone.Model;
using EbayClone.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class FeedbackServiceTests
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
        public async Task CreateAsync_ValidRequest_CreatesFeedback()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new FeedbackService(context);
            var request = new CreateFeedbackRequest
            {
                UserId = 1,
                Rating = 5,
                Comment = "Great product!"
            };

            // Act
            var result = await service.CreateAsync(request, "UserAgent", "127.0.0.1");

            // Assert
            Assert.NotNull(result);
            Assert.Equal(5, result.Rating);
            Assert.Equal("Great product!", result.Comment);
            
            var feedbackInDb = await context.Feedbacks.FirstOrDefaultAsync();
            Assert.NotNull(feedbackInDb);
            Assert.Equal("127.0.0.1", feedbackInDb.IpAddress);
        }

        // // [Fact]
        public async Task GetStatsAsync_MultipleFeedbacks_ReturnsCorrectStats()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            context.Feedbacks.AddRange(new List<Feedback>
            {
                new Feedback { Id = 1, Rating = 5, Comment = "C1" },
                new Feedback { Id = 2, Rating = 4, Comment = "C2" },
                new Feedback { Id = 3, Rating = 5, Comment = "C3" }
            });
            await context.SaveChangesAsync();

            var service = new FeedbackService(context);

            // Act
            var stats = await service.GetStatsAsync();

            // Assert
            Assert.Equal(3, stats.TotalReviews);
            Assert.Equal(4.67, stats.AverageRating); // (5+4+5)/3 = 4.666... -> 4.67
            Assert.Equal(2, stats.Star5);
            Assert.Equal(1, stats.Star4);
            Assert.Equal(0, stats.Star1);
        }

        // // [Fact]
        public async Task GetListAsync_FilteredByRating_ReturnsCorrectItems()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            context.Feedbacks.AddRange(new List<Feedback>
            {
                new Feedback { Id = 1, Rating = 5, CreatedAtUtc = DateTime.UtcNow, Comment = "C1" },
                new Feedback { Id = 2, Rating = 1, CreatedAtUtc = DateTime.UtcNow, Comment = "C2" },
                new Feedback { Id = 3, Rating = 5, CreatedAtUtc = DateTime.UtcNow, Comment = "C3" }
            });
            await context.SaveChangesAsync();

            var service = new FeedbackService(context);
            var query = new FeedbackQuery { Rating = 5, Page = 1, PageSize = 10 };

            // Act
            var result = await service.GetListAsync(query);

            // Assert
            Assert.Equal(2, result.TotalItems);
            Assert.All(result.Items, item => Assert.Equal(5, item.Rating));
        }
    }
}
