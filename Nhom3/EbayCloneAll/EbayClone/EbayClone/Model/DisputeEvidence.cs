using EbayClone.dto.Attributes;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class DisputeEvidence
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int DisputeId { get; set; }

        [ForeignKey("DisputeId")]
        public Dispute Dispute { get; set; }

        [Required]
        [MaxLength(500)]
        public string FileUrl { get; set; }

        [MaxLength(50)]
        public string FileType { get; set; }

        public DateTime UploadedAt { get; set; } = DateTime.Now;

        [Required]
        public int UploadedById { get; set; }

        [ForeignKey("UploadedById")]
        public User UploadedBy { get; set; }
    }
}
