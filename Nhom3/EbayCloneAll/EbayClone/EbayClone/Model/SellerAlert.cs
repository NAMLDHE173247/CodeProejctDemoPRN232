using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class SellerAlert
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required] public int SellerId { get; set; }
        [ForeignKey(nameof(SellerId))] public User Seller { get; set; }

        [Required] public int Severity { get; set; } // 1/2/3

        [Required, MaxLength(50)]
        public string Type { get; set; } // DISPUTE_RATE_HIGH, INR_SPIKE...

        [Required, MaxLength(200)]
        public string Title { get; set; }

        [Required, MaxLength(2000)]
        public string Message { get; set; }

        public bool IsRead { get; set; } = false;

        [MaxLength(100)]
        public string? TriggerRule { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}