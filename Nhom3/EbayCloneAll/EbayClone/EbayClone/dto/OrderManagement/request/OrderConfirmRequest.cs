using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.OrderManagement.request
{
    public class OrderConfirmRequest
    {
        [Required]
        public int OrderId { get; set; }
    }
}
