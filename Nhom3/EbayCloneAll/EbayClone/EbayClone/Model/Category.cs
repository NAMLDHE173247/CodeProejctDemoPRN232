using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.Model
{
    [AuditTrack(true)]
    public class Category
    {
        [Key] public int Id { get; set; }
        [Required][MaxLength(100)] public string Name { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
