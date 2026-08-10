using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class Order
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        public DateTime Date { get; set; }

        [MaxLength(255)]
        public string Address { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Amount { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Shipprice { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Discout { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Total { get; set; }

        public int Status { get; set; }

        public int SellerId { get; set; }
        public User Seller { get; set; }

        [MaxLength(50)]
        public string VoucherApply { get; set; }
        public int BuyerId { get; set; }
        public User Buyer { get; set; }
        public decimal? CommissionFee { get; set; }
        public DateTime CreateAt { get; set; }

        public DateTime? EstimatedShipDate { get; set; }

        public DateTime? ActualShipDate { get; set; }
        public DateTime? EstimatedArrivalDate { get; set; }

        public DateTime? ActualArrivalDate { get; set; }

        public DateTime? AdminWarnedSellerAt { get; set; }
        public bool IsAdminIntervened { get; set; }

        public bool IsRelease { get; set; } = false;
        public DateTime? CompletedDate { get; set; }
        public DateTime? ReleasedDate { get; set; }
        public string? TrackingNumber { get; set; }

        public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
    }
}
