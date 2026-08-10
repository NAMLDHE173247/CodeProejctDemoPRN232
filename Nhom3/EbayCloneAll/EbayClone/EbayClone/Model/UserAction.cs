using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.Model
{
    [AuditTrack]
    public class UserAction
    {
        [Key] public int Id { get; set; }
        [Required][MaxLength(100)] public string Name { get; set; }
        public double Weight { get; set; }
    }
}
