using System.Collections.Generic;

namespace EbayClone.dto.AccountApproval.Request
{
    public class BulkApprovalRequest
    {
        public List<int> UserIds { get; set; } = new();
        public string? RejectReason { get; set; }
    }
}
