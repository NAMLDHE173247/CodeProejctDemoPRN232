using System;

namespace EbayClone.dto.DisputeManagement.response
{
    public class AdminDisputeListResponse
    {
        public int DisputeId { get; set; }
        public int OrderId { get; set; }
        public string SellerName { get; set; }
        public decimal OrderAmount { get; set; }
        public string IssueType { get; set; }
        public string CaseStatus { get; set; }
        public string Description { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
