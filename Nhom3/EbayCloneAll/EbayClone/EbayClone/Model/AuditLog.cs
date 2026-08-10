using EbayClone.dto.Attributes;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Models
{

    public class AuditLog
    {
        [Key]
        public Guid Id { get; set; }

        public int? UserId { get; set; }

        public string EntityType { get; set; }

        public string EntityId { get; set; }

        public string Action { get; set; }

        public string? OldData { get; set; }

        public string? NewData { get; set; }

        public bool CanRevert { get; set; }

        public DateTime CreatedAt { get; set; }
        public string? IpAddress { get; set; }

        public string? UserAgent { get; set; }

        public string? Endpoint { get; set; }

        public string? Method { get; set; }

        public ICollection<AuditLogSensitiveData> SensitiveData { get; set; }
           = new List<AuditLogSensitiveData>();
        [NotMapped]
        public EntityEntry? Entry { get; set; }
    }
}