using EbayClone.dto.Analystic;

namespace EbayClone.Services.Interface
{
    public interface IAnalysticsService
    {
        Task<ChartResponseDto> GetOrderMetrics(DateTime? from, DateTime? to);
        Task<ConversionDto> GetConversionMetrics(DateTime? from, DateTime? to);
        Task<RevenueDto> GetRevenueMetrics(DateTime? from, DateTime? to);
        Task<RevenueAnalyticsResponseDto> GetRevenueAnalytics(DateTime startDate, DateTime endDate);
        Task<UserActionsAnalyticsResponseDto> GetUserActionsAnalytics(DateTime startDate, DateTime endDate);
        Task<UserDistributionAnalyticsResponseDto> GetUserDistributionAnalytics();
        Task<ReportsAnalyticsResponseDto> GetReportsAnalytics(DateTime startDate, DateTime endDate);
        Task<OrderRateAnalyticsResponseDto> GetOrderRateAnalytics(DateTime? startDate, DateTime? endDate);
        Task<ChartResponseDto> GetRegistrationsAnalytics(DateTime startDate, DateTime endDate);
        Task<FunnelDto> GetFunnelMetrics(DateTime? from, DateTime? to);

        
    }
}
