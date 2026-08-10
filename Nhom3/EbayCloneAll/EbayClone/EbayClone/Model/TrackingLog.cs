using System.ComponentModel.DataAnnotations;

namespace EbayClone.Models
{
    public class TrackingLog
    {
        [Key]
        public Guid Id { get; set; }

        public int? UserId { get; set; }

        [Required]
        public string EventType { get; set; }

        [Required]
        public string EntityType { get; set; }

        public string? EntityId { get; set; }
        [MaxLength(2000)]
        public string? Metadata { get; set; }

        public string? Device { get; set; }

        public string? IpAddress { get; set; }

        public string? SessionId { get; set; }

        public DateTime CreatedAt { get; set; }
    }
}