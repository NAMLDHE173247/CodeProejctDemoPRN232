using EbayClone.Enums;

namespace EbayClone.dto.Dispute.Request
{
    public class AdminDecisionRequestDto
    {
        public string Decision { get; set; }
        public DisputeRecipient TargetUser { get; set; }
    }
}
