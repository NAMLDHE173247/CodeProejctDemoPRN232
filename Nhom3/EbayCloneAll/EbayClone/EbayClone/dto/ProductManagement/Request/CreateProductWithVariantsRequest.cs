namespace EbayClone.dto.ProductManagement.Request
{
    public class CreateProductWithVariantsRequest
    {
        public string Name { get; set; }
        public string? Description { get; set; }
        public string? Tags { get; set; }
        public int CategoryId { get; set; }
        public int StoreId { get; set; }
        public int BranchId { get; set; }
        public string Images { get; set; }
        public decimal Price { get; set; }
        public int StockQuantity { get; set; }
        public double Weight { get; set; }
        public bool IsAuction { get; set; }
        public DateTime? AuctionTime { get; set; }
        public List<CreateProductVariantRequest>? Variants { get; set; }
    }
}
