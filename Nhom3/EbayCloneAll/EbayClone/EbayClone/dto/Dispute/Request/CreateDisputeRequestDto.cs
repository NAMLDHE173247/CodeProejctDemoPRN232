using System;
using System.Collections.Generic;

namespace EbayClone.dto.Dispute.Request
{
    public class CreateDisputeRequestDto
    {
        public int OrderId { get; set; }
        public string Reason { get; set; }
        public string Description { get; set; }
        public string DisputeType { get; set; }
        public int? ProductId { get; set; }
        public List<string> EvidenceImages { get; set; } = new();
    }
}
