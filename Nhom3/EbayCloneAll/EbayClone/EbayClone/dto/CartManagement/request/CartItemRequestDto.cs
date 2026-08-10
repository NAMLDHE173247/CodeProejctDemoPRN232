using System.ComponentModel.DataAnnotations;
namespace EbayClone.dto.CartManagement.request
{
    public class CartItemRequestDto
    {
        [Required]
        public int ProductVariantId { get; set; }
        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be greater than 0")]
        public int Quantity { get; set; }   
        
    }
}
