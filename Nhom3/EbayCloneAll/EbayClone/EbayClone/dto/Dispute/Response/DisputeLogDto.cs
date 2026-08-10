using System;

namespace EbayClone.dto.Dispute.Response
{
    public class DisputeLogDto
    {
        public int Id { get; set; }
        public string Action { get; set; }
        public int PerformedById { get; set; }
        public string PerformedByName { get; set; }
        public string Note { get; set; }
        public int DisputeId { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
