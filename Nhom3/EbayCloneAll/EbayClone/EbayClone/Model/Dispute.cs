using EbayClone.dto.Attributes;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack(true)]
    public class Dispute
    {
        [Key] public int Id { get; set; }
        [Required] public int OrderId { get; set; }
        [Required] public int RaisedById { get; set; }
        [ForeignKey("RaisedById")]
        public User RaisedBy { get; set; }

        [ForeignKey("OrderId")]
        public Order Order { get; set; }

        [MaxLength(200)] public string Reason { get; set; } // Phân loại: "Hàng vỡ", "Không đúng mô tả"...
        [MaxLength(1000)] public string Description { get; set; }
        [MaxLength(50)] public string Status { get; set; } // Pending, Processing, Resolved, Rejected

        public int? ProductId { get; set; }

        [Required]
        [MaxLength(50)]
        public string? DisputeType { get; set; }

        [MaxLength(1000)]
        public string? AdminDecision { get; set; }

        public DateTime? ResolvedAt { get; set; }

        public DateTime CreateAt { get; set; } = DateTime.Now;

        // --- Buyer-Seller Dispute Fields ---

        /// <summary>Buyer chọn: ContinueWaiting | RequestRefund</summary>
        [MaxLength(50)]
        public string? BuyerChoice { get; set; }

        /// <summary>Thông tin tracking mà Seller cung cấp</summary>
        [MaxLength(500)]
        public string? SellerTrackingInfo { get; set; }

        /// <summary>Deadline để Seller gửi tracking (3 ngày từ lúc Buyer respond ContinueWaiting)</summary>
        public DateTime? SellerResponseDeadline { get; set; }

        /// <summary>Deadline để Buyer trả hàng (15 ngày kể từ khi yêu cầu trả hàng)</summary>
        public DateTime? ReturnDeadline { get; set; }

        /// <summary>Đã leo thang lên Admin chưa</summary>
        public bool EscalatedToAdmin { get; set; } = false;

        /// <summary>Buyer chọn sau khi Admin đưa ra quyết định: AcceptResolution | ContinueDispute</summary>
        [MaxLength(50)]
        public string? BuyerEscalationChoice { get; set; }
    }
}
