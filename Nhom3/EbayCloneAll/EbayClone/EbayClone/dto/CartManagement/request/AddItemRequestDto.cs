using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.CartManagement.request
{
    public class AddItemRequestDto
    {
        [Required]
        public int ProductVariantId { get; set; }
    }
}
