using EbayClone.dto.OrderManagement.response;
using System.Collections.Generic;

namespace EbayClone.dto.DisputeManagement.response
{
    public class DisputeDetailResponse : DisputeResponse
    {
        public string EvidenceImage { get; set; }
        public OrderConfirmDetailResponse OrderDetail { get; set; }
        public string BuyerName { get; set; }
    }
}
