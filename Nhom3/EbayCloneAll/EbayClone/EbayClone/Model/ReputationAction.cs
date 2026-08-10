using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace EbayClone.Model
{
    [AuditTrack]
    public class ReputationAction
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int ProductId { get; set; }
        [JsonIgnore]
        public Product Product { get; set; }

        [Required]
        public string Action { get; set; }

        // +10, -5, -20,...
        public int ScoreChange { get; set; }

        [MaxLength(500)]
        public string Reason { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public int? CreatedByUserId { get; set; }
        public User CreatedByUser { get; set; }
    }
}
