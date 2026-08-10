using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.Model
{
    [AuditTrack]
    public class Tag
    {
        [Key] public int Id { get; set; }
        [Required][MaxLength(100)] public string Name { get; set; }
        [Required]public int CategoryId { get; set; }
        public Category Category { get; set; }
    }
}
