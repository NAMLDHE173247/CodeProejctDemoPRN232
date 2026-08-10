namespace EbayClone.dto.DisputeManagement.request
{
    public class ResolveDisputeRequest
    {
        public bool AcceptBuyerClaim { get; set; } // True = Refund Buyer, False = Pay Seller/Reject
        public string AdminNote { get; set; }
    }
}
