using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Models
{
    public class AuditLogSensitiveData
    {
        [Key]
        public Guid Id { get; set; }

        public Guid AuditLogId { get; set; }

        [ForeignKey(nameof(AuditLogId))]
        public AuditLog AuditLog { get; set; }

        [Required]
        [MaxLength(200)]
        public string FieldName { get; set; }

        public string? OldValueProtected { get; set; }

        public string? NewValueProtected { get; set; }

        [MaxLength(50)]
        public string StorageMode { get; set; } = "Protected";
        // Protected | Redacted

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}