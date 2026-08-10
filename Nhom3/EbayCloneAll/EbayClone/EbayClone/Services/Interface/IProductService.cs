using EbayClone.dto.ProductManagement.Request;
using EbayClone.dto.ProductManagement.Response;
using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface IProductService
    {
        public Task<List<LowReputationProduct>> GetLowReputationProductsAsync();
        public Task<Product> GetProductAsync(int productId);
        public Task<List<Product>> GetProductsAsync(ProductSearchDto searchDto);
        public Task<List<Product>> GetMyProductsAsync(int userId);
        public Task<Product> CreateProductAsync(CreateProductWithVariantsRequest request);
        public Task<List<Product>> GetApprovedProductsAsync();
        public Task<Product> UpdateProductAsync(int productId, UpdateProductRequestDto request);
        public Task<ProductVariant> AddVariantAsync(int productId, AddVariantRequestDto request);
        public Task<ProductVariant> UpdateVariantAsync(int variantId, UpdateVariantRequestDto request);
        public Task DeleteVariantAsync(int variantId);
        public Task SaveProductWithSearch(Product product);
        public Task<List<ProductResponseDto>> GetBySearchAsync(string input, int page);
        public Task<List<ProductResponseDto>> GetBySearchThroughRedisAsync(string input, int page);
        Task<List<Product>> SearchElasticAsync(string keyword);
        Task<List<Product>> GetRecommendedProductsAsync(int userId);
        Task<List<Product>> GetTrendingProductsAsync();
        Task<List<Product>> GetProductsByIdsAsync(List<int> ids);

        Task<List<Product>> GetAllProductsAsync();
        Task<List<Product>> GetAdminProductsAsync(int? status, int? categoryId);
        Task UpdateProductStatusAsync(int productId, int status, string reason);
        Task DeleteProductAsync(int productId);
        Task<List<Product>> GetHybridRecommend(int userId);
        Task<List<ProductSuggestionDto>> GetProductSuggestionsAsync(string query, int size = 10);
    }
}
