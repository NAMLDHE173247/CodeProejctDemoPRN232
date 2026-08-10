using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
namespace EbayClone.Model
{
    [AuditTrack]
    public class Store
    {
        public int Id { get; set; }
        [Required, MaxLength(200)] public string Name { get; set; }
        public string AvatarUrl { get; set; }
        public string BackGroundUrl { get; set; }
        [Required]public int UserId { get; set; }
        public User User { get; set; }
        public bool isOfficial { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal Revenue { get; set; } = 0;
        public bool IsTopRated { get; set; } = false;
        public bool IsAboveStandard { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
