using EbayClone.dto.ProductManagement.Response;
using EbayClone.Model;
using Microsoft.Identity.Client;

namespace EbayClone.Mapper
{
    public class ProductMapper
    {
        private  static readonly string LinkProductBasic = "api/products/";
        public static LowReputationProduct FromProductToLowReputation(Product product)
        {
            return new LowReputationProduct
            {
                Id = product.Id,
                Image = product.Images,
                Name = product.Name,
                Reputation = product?.ReputationActions.Sum(action => action.ScoreChange) ?? 0,
                ShopName = product.Store.Name,
                Link = LinkProductBasic + product.Id,
            };
        }
        public static ProductResponseDto FromProductToDto(Product product)
        {
            if (product == null) return null;

            return new ProductResponseDto
            {
                Id = product.Id,
                Name = product.Name,
                Thumbnail = product.Images,
                DisplayPrice = (product.SalePrice.HasValue && product.SalePrice.Value > 0) ? product.SalePrice.Value : product.Price,


                IsAuction = product.IsAuction,
                AuctionTime = product.AuctionTime,

                StockQuantity = product.StockQuantity,
                IsPreOrder = product.IsPreOrder,

                StoreName = product.Store?.Name ?? string.Empty,
                StoreId = product.StoreId,
                CategoryName = product.Category?.Name ?? string.Empty,
                CategoryId = product.CategoryId,
                ApprovalStatus = product.ApprovalStatus,
                RejectReason = product.RejectReason,
                IsVisible = product.IsVisible,
                Price = product.Price,
                LinkDetail = LinkProductBasic + product.Id,
                CreatedAt = product.CreatedAt
            };
        }

        public static ProductDetailResponseDto FromProductToDetailDto(Product product)
        {
            if (product == null) return null;

            return new ProductDetailResponseDto
            {
                Id = product.Id,
                Name = product.Name,
                Description = product.Description,
                Tags = product.Tags,
                CategoryId = product.CategoryId,
                CategoryName = product.Category?.Name,
                
                StoreId = product.StoreId,
                StoreName = product.Store?.Name,
                StoreAvatarUrl = product.Store?.AvatarUrl,
                StoreRevenue = product.Store?.Revenue ?? 0,
                StoreIsTopRated = product.Store?.IsTopRated ?? false,
                StoreIsOfficial = product.Store?.isOfficial ?? false,
                StoreCreatedAt = product.Store?.CreatedAt ?? DateTime.UtcNow,
                
                IsAuction = product.IsAuction,
                AuctionTime = product.AuctionTime,
                Images = product.Images,
                Video = product.Video,
                
                Origin = product.Origin,
                Material = product.Material,
                Gender = product.Gender,
                MinOrderQuantity = product.MinOrderQuantity,
                MaxOrderQuantity = product.MaxOrderQuantity,
                StockQuantity = product.StockQuantity,
                HasSizeConversion = product.HasSizeConversion,
                
                Price = product.Price,
                SalePrice = product.SalePrice,
                HasMultiplePriceRanges = product.HasMultiplePriceRanges,
                Weight = product.Weight,
                Dimensions = product.Dimensions,
                IsPreOrder = product.IsPreOrder,
                ApprovalStatus = product.ApprovalStatus,
                IsVisible = product.IsVisible,
                CreatedAt = product.CreatedAt,
                
                ProductVariants = product.ProductVariants,
                ReputationActions = product.ReputationActions
            };
        }
    }
}
