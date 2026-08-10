using EbayClone.Enums;

namespace EbayClone.dto.DisputeBuyerSeller.Request
{
    public class BuyerRespondDto
    {
        /// <summary>
        /// Buyer chọn: 1 = ContinueWaiting, 2 = RequestRefund
        /// </summary>
        public BuyerDisputeChoice Choice { get; set; }
    }
}
