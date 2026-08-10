using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.Model
{
    [AuditTrack]
    public class Interaction
    {
        [Key] public int Id { get; set; }
        [Required] public int UserId { get; set; }
        public User User { get; set; }
        [Required] public int ProductId { get; set; }
        public Product Product { get; set; }
        [Required] public int ActionId { get; set; }
        public UserAction Action { get; set; }  
        public DateTime Timestamp { get; set; } 
    }
}
