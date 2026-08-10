using EbayClone.Enums;

namespace EbayClone.dto.Dispute.Request
{
    public class HandleOrderActionRequestDto
    {
        /// <summary>
        /// Hành động xử lý đơn hàng (xem DisputeOrderAction enum).
        /// 1=RejectBuyerRefund, 2=ApproveBuyerRefund, 3=CancelOrder,
        /// 4=ForceCompleteOrder, 5=ReleaseSellerPayment, 6=ApplySellerPenalty, 7=RemoveSellerPenalty
        /// </summary>
        public DisputeOrderAction Action { get; set; }

        /// <summary>
        /// Ghi chú của admin (tùy chọn).
        /// </summary>
        public string? Note { get; set; }
    }
}
