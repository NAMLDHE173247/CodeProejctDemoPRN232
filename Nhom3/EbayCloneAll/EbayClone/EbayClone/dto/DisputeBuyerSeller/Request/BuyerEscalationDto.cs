using EbayClone.Enums;

namespace EbayClone.dto.DisputeBuyerSeller.Request
{
    public class BuyerEscalationDto
    {
        /// <summary>
        /// Buyer chọn sau khi Admin đã đưa ra quyết định:
        /// 1 = AcceptResolution (chấp nhận kết quả), 2 = ContinueDispute (tiếp tục khiếu nại)
        /// </summary>
        public BuyerEscalationChoice Choice { get; set; }

        /// <summary>
        /// Ghi chú thêm của Buyer (không bắt buộc).
        /// </summary>
        public string? Note { get; set; }
    }
}
