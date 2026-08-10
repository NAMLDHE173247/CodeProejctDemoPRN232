using System.ComponentModel.DataAnnotations;
using System.Runtime.CompilerServices;

namespace EbayClone.dto.OrderManagement.request
{
    public class OrderSearchDto
    {
        [StringLength(100, ErrorMessage = "Search must be from 1 to 100")]
        public string? Keyword {  get; set; }
        public decimal? minPrice { get; set; }
        public decimal? maxPrice { get; set; }
        public int? status { get; set; }

        public DateOnly? fromDate { get; set; }
        public DateOnly? toDate { get; set; }
    }
}
