using EbayClone.dto.Attributes;
using EbayClone.Enum;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class ProductReport
    {
        public int Id { get; set; }

        // Foreign keys
        public int ProductId { get; set; }
        public int ReporterId { get; set; }

        public ReportReason Reason { get; set; } 
        public string? Description { get; set; }

        public ReportStatus Status { get; set; } = ReportStatus.Pending;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? ResolvedAt { get; set; }

        public string? AdminNote { get; set; }
        public virtual ICollection<ReportEvidence> Evidences { get; set; } = new List<ReportEvidence>();

        // Navigation properties
        [ForeignKey("ProductId")]
        public Product Product { get; set; }

        [ForeignKey("ReporterId")]
        public User Reporter { get; set; }
    }
}