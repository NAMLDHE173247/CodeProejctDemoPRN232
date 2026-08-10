using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class SellerEnforcementCase
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required] public int SellerId { get; set; }
        [ForeignKey(nameof(SellerId))] public User Seller { get; set; }

        [Required, MaxLength(30)]
        public string Status { get; set; } = "Open"; // Open, Investigating, Resolved, Rejected, Closed

        [Required] public int Severity { get; set; } // 1/2/3

        [Required, MaxLength(80)]
        public string Category { get; set; } // DISPUTE, PAYMENT, SHIPPING, POLICY...

        [Required, MaxLength(200)]
        public string Summary { get; set; }

        [MaxLength(4000)]
        public string? EvidenceJson { get; set; }

        [MaxLength(50)]
        public string? RecommendedAction { get; set; } // WARN, RESTRICT, SUSPEND, BAN

        public int? ReviewedByAdminId { get; set; }
        [ForeignKey(nameof(ReviewedByAdminId))] public User? ReviewedByAdmin { get; set; }

        [MaxLength(1000)]
        public string? AdminNote { get; set; }

        public bool HasAppeal { get; set; } = false;
        public int AppealStep { get; set; } = 0; // 0: None, 1: Initiated, 2: Inquiry Sent, 3: Response Submitted, 4: Completed

        [MaxLength(2000)]
        public string? AppealText { get; set; }

        [MaxLength(4000)]
        public string? InquiryJson { get; set; }

        [MaxLength(4000)]
        public string? ResponseJson { get; set; }

        public DateTime? AppealAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime? UpdatedAt { get; set; }
    }
}