using EbayClone.Enum;
using EbayClone.Model;

namespace EbayClone.dto.Report
{
    public class ReportFilterRequest
    {
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }

        public string? Reason { get; set; }

        public int? ProductId { get; set; }
        public int? ReporterId { get; set; }
        public int? SellerId { get; set; }

        public ReportStatus? Status { get; set; }
    }
}
