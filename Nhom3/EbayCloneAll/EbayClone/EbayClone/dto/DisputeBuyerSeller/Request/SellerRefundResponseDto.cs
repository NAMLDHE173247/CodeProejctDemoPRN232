namespace EbayClone.dto.DisputeBuyerSeller.Request
{
    public class SellerRefundResponseDto
    {
        /// <summary>
        /// Seller đồng ý hoàn tiền đầy đủ không?
        /// </summary>
        public bool AcceptRefund { get; set; }

        /// <summary>
        /// Số tiền khấu trừ (nếu hàng bị hư hỏng một phần do buyer, AcceptRefund = false).
        /// </summary>
        public decimal? PartialDeductionAmount { get; set; }

        /// <summary>
        /// Lý do từ chối hoặc giải thích của Seller.
        /// </summary>
        public string? Reason { get; set; }

        /// <summary>
        /// Seller có bằng chứng đã gửi hàng không? (Nếu true và hàng đã ship, không hoàn tiền)
        /// </summary>
        public bool HasShippingProof { get; set; }
    }
}
