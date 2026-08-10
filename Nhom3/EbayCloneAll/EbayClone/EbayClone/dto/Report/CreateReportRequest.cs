using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;
using EbayClone.Enum;

namespace EbayClone.dto.Report
{
    public class CreateReportRequest
    {
        [Required]
        public int ProductId { get; set; }

        [Required]
        public ReportReason Reason { get; set; }

        [MaxLength(1000)]
        public string? Description { get; set; }

        public List<IFormFile>? Images { get; set; }
    }
}
