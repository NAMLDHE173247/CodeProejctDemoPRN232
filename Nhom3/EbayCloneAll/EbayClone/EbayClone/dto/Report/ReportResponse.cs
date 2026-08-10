using EbayClone.Model;
using EbayClone.Enum;

namespace EbayClone.dto.Report
{
    public class ReportResponse
    {
        public int Id { get; set; }

        public string ProductName { get; set; }
        public string Seller { get; set; }        // ✅ thêm
        public string ReportedBy { get; set; }

        public string Reason { get; set; }
        public string Status { get; set; }

        public DateTime CreatedAt { get; set; }

        public string? ImageUrl { get; set; }     // ✅ thêm
    }
}
