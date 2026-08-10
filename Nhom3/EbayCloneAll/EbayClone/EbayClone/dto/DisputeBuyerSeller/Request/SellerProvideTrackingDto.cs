namespace EbayClone.dto.DisputeBuyerSeller.Request
{
    public class SellerProvideTrackingDto
    {
        /// <summary>
        /// Mã tracking hoặc URL tracking của đơn hàng.
        /// </summary>
        public string TrackingInfo { get; set; }

        /// <summary>
        /// Ghi chú thêm của Seller (không bắt buộc).
        /// </summary>
        public string? Note { get; set; }
    }
}
