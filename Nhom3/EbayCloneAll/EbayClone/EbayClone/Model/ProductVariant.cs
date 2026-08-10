using EbayClone.dto.Attributes;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace EbayClone.Model
{
    [AuditTrack]
    public class ProductVariant
    {
        [Key][DatabaseGenerated(DatabaseGeneratedOption.Identity)] public int Id { get; set; }
        [Required] public int ProductId { get; set; }
        [JsonIgnore][ValidateNever]
        public Product Product { get; set; }
        [Required][MaxLength(50)] public string Name { get; set; }
        [Column(TypeName = "decimal(18,2)")] public decimal Price { get; set; }
        public int Quantity { get; set; } 
    }
}
