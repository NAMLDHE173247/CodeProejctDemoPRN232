using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack(true)]
    public class Branch
    {
        [Key][DatabaseGenerated(DatabaseGeneratedOption.Identity)] public int Id { get; set; }
        [Required][MaxLength(100)] 
        public string Name { get; set; }
        [MaxLength(100)] 
        public string? NormalizeName { get; set; }
        [MaxLength(255)] 
        public string? LogoUrl { get; set; }
        [MaxLength(100)] 
        public string? Owner { get; set; }
    }
}
