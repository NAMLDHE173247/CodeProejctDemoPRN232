using EbayClone.Model;
using EbayClone.Enum;

namespace EbayClone.dto.Report
{
    public class ReportDetailResponse
    {
        public int Id { get; set; }

        public string ProductName { get; set; }
        public string Seller { get; set; }
        public string ReportedBy { get; set; }
        public string Reason { get; set; }
        public string? Description { get; set; }
        public ReportStatus Status { get; set; }
        public string? AdminNote { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ResolvedAt { get; set; }
        public List<string> EvidenceUrls { get; set; } = new List<string>();
    }
}
