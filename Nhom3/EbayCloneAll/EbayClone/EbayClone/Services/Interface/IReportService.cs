using EbayClone.dto.Report;
using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface IReportService
    {
        Task<List<ReportResponse>> GetAllReportsAsync();

        Task<ReportDetailResponse?> GetReportDetailAsync(int reportId);

        Task<bool> ApproveReportAsync(int reportId, string? adminNote);
        Task<bool> RejectReportAsync(int reportId, string? adminNote);
        Task<bool> CreateReportAsync(CreateReportRequest request, int userId);
    }
}
