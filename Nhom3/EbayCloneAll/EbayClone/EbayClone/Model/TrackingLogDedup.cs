using System.ComponentModel.DataAnnotations;

namespace EbayClone.Models
{
    public class TrackingLogDedup
    {
        [Key]
        public Guid TrackingLogId { get; set; }

        public DateTime FirstSeenAt { get; set; } = DateTime.UtcNow;
    }
}