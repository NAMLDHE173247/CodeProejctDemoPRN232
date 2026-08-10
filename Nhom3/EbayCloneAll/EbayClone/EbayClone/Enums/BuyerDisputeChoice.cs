namespace EbayClone.Enums
{
    /// <summary>
    /// Buyer chọn hướng xử lý khi chưa nhận được hàng (Item Not Received).
    /// </summary>
    public enum BuyerDisputeChoice
    {
        /// <summary>Tiếp tục đợi — Seller có 3 ngày để gửi tracking.</summary>
        ContinueWaiting = 1,

        /// <summary>Yêu cầu hoàn tiền đầy đủ (bao gồm phí ship).</summary>
        RequestRefund = 2
    }
}
