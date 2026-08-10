using EbayClone.dto.Attributes;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class DisputeLogs
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int DisputeId { get; set; }

        [ForeignKey("DisputeId")]
        public Dispute Dispute { get; set; }

        [Required]
        [MaxLength(100)]
        public string Action { get; set; }

        [Required]
        public int PerformedById { get; set; }

        [ForeignKey("PerformedById")]
        public User PerformedBy { get; set; }

        public string? Note { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}
