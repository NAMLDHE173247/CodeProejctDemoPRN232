using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.ProductManagement.Request
{
    public class UpdateProductRequestDto
    {
        [Required]
        public string Name { get; set; }
        public string? Description { get; set; }
        public string? Tags { get; set; }
        [Required]
        public int CategoryId { get; set; }
        public string? Images { get; set; }
        public decimal Price { get; set; }
        public int StockQuantity { get; set; }
        public double Weight { get; set; }
        public bool IsAuction { get; set; }
        public DateTime? AuctionTime { get; set; }
    }
}
