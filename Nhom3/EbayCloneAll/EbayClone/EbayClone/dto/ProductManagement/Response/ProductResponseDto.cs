namespace EbayClone.dto.ProductManagement.Response
{
    public class ProductResponseDto
    {
        public int Id { get; set; }

        public string Name { get; set; }

        public string Thumbnail { get; set; }

        public decimal DisplayPrice { get; set; }

        public bool IsAuction { get; set; }

        public DateTime? AuctionTime { get; set; }

        public int StockQuantity { get; set; }

        public bool IsPreOrder { get; set; }

        public string StoreName { get; set; }
        public int StoreId { get; set; }
        public string CategoryName { get; set; }
        public int CategoryId { get; set; }
        public int ApprovalStatus { get; set; }
        public string RejectReason { get; set; }
        public bool IsVisible { get; set; }
        public string LinkDetail { get; set; }
        public decimal Price { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
