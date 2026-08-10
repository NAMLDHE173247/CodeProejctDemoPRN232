using EbayClone.Model;
using EbayClone.Services.Imp;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Microsoft.AspNetCore.Http;
using Moq;

namespace Tests.Services
{
    public class CartServiceTests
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
        public async Task GetCart_ExistingBuyer_ReturnsCartWithItems()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 1;
            var cart = new Cart { Id = 1, BuyerId = buyerId };
            var product = new Product { Id = 1, Name = "Test Product", CategoryId = 1, StoreId = 1, BranchId = 1 };
            var variant = new ProductVariant { Id = 1, Product = product, ProductId = 1, Name = "Standard" };
            var item = new CartItem { Id = 1, Cart = cart, ProductVariant = variant, Quantity = 2 };
            
            context.Carts.Add(cart);
            context.Products.Add(product);
            context.ProductVariants.Add(variant);
            context.CartItems.Add(item);
            await context.SaveChangesAsync();

            var service = new CartService(context);

            // Act
            var result = await service.GetCart(buyerId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(buyerId, result.BuyerId);
            Assert.Single(result.Items);
            Assert.Equal("Test Product", result.Items.First().ProductVariant.Product.Name);
        }

        // // [Fact]
        public async Task GetOrCreateCart_ExistingBuyer_ReturnsExistingCart()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 1;
            var cart = new Cart { Id = 1, BuyerId = buyerId };
            context.Carts.Add(cart);
            await context.SaveChangesAsync();

            var service = new CartService(context);

            // Act
            var result = await service.GetOrCreateCart(buyerId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(1, result.Id);
        }

        // // [Fact]
        public async Task GetOrCreateCart_NewBuyer_CreatesAndReturnsNewCart()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var buyerId = 5;
            var service = new CartService(context);

            // Act
            var result = await service.GetOrCreateCart(buyerId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(buyerId, result.BuyerId);
            Assert.Contains(result, context.Carts.Local);
        }

        // // [Fact]
        public void RemoveCartEmpty_EmptyCart_RemovesFromContext()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var cart = new Cart { Id = 1, Items = new List<CartItem>() };
            context.Carts.Add(cart);
            context.SaveChanges();

            var service = new CartService(context);

            // Act
            service.RemoveCartEmpty(cart);

            // Assert
            Assert.DoesNotContain(cart, context.Carts.Local);
        }

        // // [Fact]
        public void RemoveCartEmpty_NotEmptyCart_DoesNotRemoveFromContext()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var cart = new Cart { Id = 1, Items = new List<CartItem> { new CartItem() } };
            context.Carts.Add(cart);
            context.SaveChanges();

            var service = new CartService(context);

            // Act
            service.RemoveCartEmpty(cart);

            // Assert
            Assert.Contains(cart, context.Carts);
        }

        // // [Fact]
        public async Task SaveAsync_CallsSaveChangesAsync()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new CartService(context);
            context.Carts.Add(new Cart { Id = 10 });

            // Act
            await service.SaveAsync();

            // Assert
            var savedCart = await context.Carts.FindAsync(10);
            Assert.NotNull(savedCart);
        }
    }
}
