namespace EbayClone.Enums
{
    /// <summary>
    /// Buyer chọn sau khi Admin đã đưa ra quyết định tranh chấp.
    /// </summary>
    public enum BuyerEscalationChoice
    {
        /// <summary>Chấp nhận kết quả từ Admin — tranh chấp đóng lại.</summary>
        AcceptResolution = 1,

        /// <summary>Tiếp tục tranh chấp — chuyển sang trạng thái Appealed.</summary>
        ContinueDispute = 2
    }
}
