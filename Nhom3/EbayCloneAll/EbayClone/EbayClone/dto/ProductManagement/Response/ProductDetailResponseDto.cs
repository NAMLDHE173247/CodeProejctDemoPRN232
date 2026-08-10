namespace EbayClone.dto.ProductManagement.Response
{
    public class ProductDetailResponseDto
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string? Description { get; set; }
        public string? Tags { get; set; }
        public int CategoryId { get; set; }
        public string? CategoryName { get; set; }
        
        public int StoreId { get; set; }
        public string? StoreName { get; set; }
        public string? StoreAvatarUrl { get; set; }
        public decimal StoreRevenue { get; set; }
        public bool StoreIsTopRated { get; set; }
        public bool StoreIsOfficial { get; set; }
        public DateTime StoreCreatedAt { get; set; }
        
        public bool IsAuction { get; set; }
        public DateTime? AuctionTime { get; set; }
        public string? Images { get; set; }
        public string? Video { get; set; }
        
        public string? Origin { get; set; }
        public string? Material { get; set; }
        public string? Gender { get; set; }
        public int MinOrderQuantity { get; set; }
        public int MaxOrderQuantity { get; set; }
        public int StockQuantity { get; set; }
        public bool HasSizeConversion { get; set; }
        
        public decimal Price { get; set; }
        public decimal? SalePrice { get; set; }
        public bool HasMultiplePriceRanges { get; set; }
        public double Weight { get; set; }
        public string? Dimensions { get; set; }
        public bool IsPreOrder { get; set; }
        public int ApprovalStatus { get; set; }
        public bool IsVisible { get; set; }
        public DateTime CreatedAt { get; set; }
        
        public object? ProductVariants { get; set; }
        public object? ReputationActions { get; set; }
    }
}
