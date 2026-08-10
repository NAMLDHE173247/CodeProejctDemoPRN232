using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.Authentication.request;
using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class UserServiceTests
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
        public async Task GetUser_ValidCredentials_ReturnsUser()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var user = new User { Id = 1, Email = "test@example.com", Password = "password123", Name = "Test User", Role = "Buyer", Status = 1, AvatarUrl = "" };
            context.Users.Add(user);
            context.SaveChanges();

            var service = new UserService(context);

            // Act
            var result = await service.GetUserAsync("test@example.com", "password123");

            // Assert
            Assert.NotNull(result);
            Assert.Equal("test@example.com", result.Email);
        }

        // // [Fact]
        public async Task GetUser_InvalidCredentials_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new UserService(context);

            var exception = await Assert.ThrowsAsync<AppException>(() => service.GetUserAsync("wrong@example.com", "wrongpass"));
            Assert.Equal(Fail.WRONG_ACCOUNT.Code, exception.Code);
        }

        // // [Fact]
        public async Task GetUser_WithAccountDto_ValidCredentials_ReturnsUser()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var user = new User { Id = 1, Email = "test@example.com", Password = "password123", Name = "Test User", Role = "Buyer", Status = 1, AvatarUrl = "" };
            context.Users.Add(user);
            context.SaveChanges();

            var service = new UserService(context);
            var accountDto = new AccountRequestDto { Username = "test@example.com", Password = "password123" };

            // Act
            var result = await service.GetUserAsync(accountDto);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("test@example.com", result.Email);
        }

        // // [Fact]
        public async Task GetUserByEmail_ExistingEmail_ReturnsUser()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var user = new User { Id = 1, Email = "test@example.com", Password = "password123", Name = "Test User", Role = "Buyer", Status = 1, AvatarUrl = "" };
            context.Users.Add(user);
            context.SaveChanges();

            var service = new UserService(context);

            // Act
            var result = await service.GetUserByEmailAsync("test@example.com");

            // Assert
            Assert.NotNull(result);
            Assert.Equal("test@example.com", result.Email);
        }

        // // [Fact]
        public async Task UpdatePassword_ExistingUser_UpdatesPassword()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var user = new User { Id = 1, Email = "test@example.com", Password = "oldpassword", Name = "Test User", Role = "Buyer", Status = 1, AvatarUrl = "" };
            context.Users.Add(user);
            context.SaveChanges();

            var service = new UserService(context);

            // Act
            await service.UpdatePasswordAsync(1, "newpassword");

            // Assert
            var updatedUser = context.Users.Find(1);
            Assert.Equal("newpassword", updatedUser.Password);
        }

        // // [Fact]
        public async Task UpdatePassword_NonExistingUser_ThrowsAppException()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new UserService(context);

            // Act & Assert
            await Assert.ThrowsAsync<AppException>(() => service.UpdatePasswordAsync(999, "newpassword"));
        }
    }
}
