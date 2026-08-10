using EbayClone.dto.Attributes;
using EbayClone.Constants;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.Model
{
    [AuditTrack(true)]
    public class Feedback
    {
        [Key] public int Id { get; set; }
        public int? UserId { get; set; }
        [Range(1, 5)] public int Rating { get; set; }
        public FeedbackTopic? Topic { get; set; }
        [MaxLength(512)]public string? UserAgent { get; set; }

        [MaxLength(45)]public string? IpAddress { get; set;}
        public User User { get; set; }
        [Required][MaxLength(2000)] public string Comment { get; set; }
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    }
}
