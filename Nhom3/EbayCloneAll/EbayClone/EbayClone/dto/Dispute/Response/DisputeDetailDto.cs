using System;
using System.Collections.Generic;

namespace EbayClone.dto.Dispute.Response
{
    public class DisputeDetailDto
    {
        public int Id { get; set; }
        public int OrderId { get; set; }
        public int RaisedById { get; set; }
        public string RaisedByName { get; set; }
        public string Reason { get; set; }
        public string Description { get; set; }
        public string Status { get; set; }
        public int? ProductId { get; set; }
        public string DisputeType { get; set; }
        public string AdminDecision { get; set; }
        public DateTime? ResolvedAt { get; set; }
        public DateTime CreateAt { get; set; }

        // Buyer-Seller fields
        public string? BuyerChoice { get; set; }
        public string? SellerTrackingInfo { get; set; }
        public DateTime? SellerResponseDeadline { get; set; }
        public DateTime? ReturnDeadline { get; set; }
        public bool EscalatedToAdmin { get; set; }
        public string? BuyerEscalationChoice { get; set; }

        public List<DisputeEvidenceDto> Evidences { get; set; } = new List<DisputeEvidenceDto>();
    }
}

