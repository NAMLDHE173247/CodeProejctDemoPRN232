using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class Payment
    {
        [Key] [DatabaseGenerated(DatabaseGeneratedOption.Identity)] public int Id { get; set; }
        [Required] public int OrderId { get; set; }
        public Order Order { get; set; }
        [Required][MaxLength(50)] public string Status { get; set; }
        [Column(TypeName = "decimal(18,2)")] public decimal Amount { get; set; }
        public DateTime? PaidAt { get; set; }
        [MaxLength(50)] public string Method { get; set; }
    }
}
