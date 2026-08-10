using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class ShippingInfor
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [MaxLength(100)]
        public string Carrier { get; set; }

        [AuditSensitive(AuditMaskType.Phone)]
        [MaxLength(100)]
        public string TrackingNumber { get; set; }

        public int Status { get; set; }

        public DateTime? EstimatedArrival { get; set; }

        public DateTime? StartDate { get; set; }

        public DateTime? ArrivalDate { get; set; }

        [MaxLength(255)]
        public string ShipperImage { get; set; }

    }
}
