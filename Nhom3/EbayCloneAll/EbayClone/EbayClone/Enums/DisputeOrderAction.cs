namespace EbayClone.Enums
{
    /// <summary>
    /// Hành động xử lý đơn hàng sau khi Admin Approve/Reject dispute.
    /// </summary>
    public enum DisputeOrderAction
    {
        /// <summary>
        /// Không hoàn tiền buyer — Order giữ nguyên Completed, tiền vẫn thuộc seller.
        /// </summary>
        RejectBuyerRefund = 1,

        /// <summary>
        /// Hoàn tiền buyer — Order → Refunded (status 4), Payment → Refunded.
        /// </summary>
        ApproveBuyerRefund = 2,

        /// <summary>
        /// Admin hủy đơn — Order → CancelledByAdmin (status 5).
        /// </summary>
        CancelOrder = 3,

        /// <summary>
        /// Admin ép đơn thành Completed — Order → Completed (status 3) + Payment → Released.
        /// Dùng khi buyer im lặng không confirm, tracking đã báo giao hàng thành công.
        /// </summary>
        ForceCompleteOrder = 4,

        /// <summary>
        /// Chỉ giải phóng tiền cho seller — Payment → Released, không đổi Order.Status.
        /// </summary>
        ReleaseSellerPayment = 5,

        /// <summary>
        /// Phạt seller — đánh dấu isTracking = true để hệ thống theo dõi.
        /// </summary>
        ApplySellerPenalty = 6,

        /// <summary>
        /// Gỡ phạt seller — isTracking = false.
        /// </summary>
        RemoveSellerPenalty = 7
    }
}
