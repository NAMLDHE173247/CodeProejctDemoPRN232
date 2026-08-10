using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.CartManagement.request
{
    public class UpdateCartItemRequestDto
    {
        [Required(ErrorMessage = "Quantity is required")]
        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be greater than 0")]
        public int Quanity { get; set; }
    }
}
