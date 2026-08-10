using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class OrderItem
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required] public int OrderId { get; set; }
        public Order Order { get; set; }
        [Required] public int ProductId { get; set; }
        public Product Product { get; set; }

        public int? ProductVariantId { get; set; }
        public ProductVariant? ProductVariant { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal UnitPriceRoot { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal UnitPrice { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal ShipFeeRoot { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal ShipFee { get; set; }

        public int Quantity { get; set; }

        public int ShippingInforId { get; set; }
        public ShippingInfor ShippingInfor { get; set; }

        public int Status { get; set; }

        [MaxLength(500)]
        public string? Comment { get; set; }

    }
}
