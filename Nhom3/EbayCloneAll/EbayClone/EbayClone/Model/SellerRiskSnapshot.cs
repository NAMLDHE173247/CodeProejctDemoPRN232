using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class SellerRiskSnapshot
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required] public int SellerId { get; set; }
        [ForeignKey(nameof(SellerId))] public User Seller { get; set; }

        public int WindowDays { get; set; } = 30;

        // metrics
        public int TotalOrders { get; set; }
        public int DisputeCount { get; set; }
        public int BuyerRaisedDisputeCount { get; set; }
        public int InrCount { get; set; }
        public int SnadCount { get; set; }
        public int PaymentFailedCount { get; set; }
        public int CancelledCount { get; set; }

        [Column(TypeName = "decimal(18,6)")]
        public decimal DisputeRate { get; set; }

        [Column(TypeName = "decimal(18,6)")]
        public decimal RiskScore { get; set; }

        [MaxLength(2000)]
        public string? Reasons { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}