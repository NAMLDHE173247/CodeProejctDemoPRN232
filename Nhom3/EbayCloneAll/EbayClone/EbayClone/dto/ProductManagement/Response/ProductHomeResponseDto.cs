namespace EbayClone.dto.ProductManagement.Response
{
    public class ProductHomeResponseDto
    {
        public int Id { get; set; }

        public string Name { get; set; }

        public string Image { get; set; }

        public decimal DisplayPrice { get; set; }

        public bool IsAuction { get; set; }
        public DateTime? AuctionTime { get; set; }

        public bool IsPreOrder { get; set; }

        public int StockQuantity { get; set; }

        public string StoreName { get; set; }

        public string LinkDetail { get; set; }
    }
}
