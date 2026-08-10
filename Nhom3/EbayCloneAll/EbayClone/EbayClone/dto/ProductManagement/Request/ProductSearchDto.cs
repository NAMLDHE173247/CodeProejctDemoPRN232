using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.ProductManagement.Request
{
    public class ProductSearchDto
    {
        [StringLength(100, ErrorMessage = "Search must be from 1 to 100")]
        public string? Keyword { get; set; }
        public int? CategoryId { get; set; }
        [Range(0, double.MaxValue)]
        public decimal? MinPrice { get; set; }
        [Range(0, double.MaxValue)]
        public decimal? MaxPrice { get; set; }
    }
}
