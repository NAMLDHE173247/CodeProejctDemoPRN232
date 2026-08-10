using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack(true)]
    public class Cart
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int BuyerId { get; set; }

        public User Buyer { get; set; }

        public ICollection<CartItem> Items { get; set; }
    }
}
