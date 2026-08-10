namespace EbayClone.dto.ApiRequestTelemetry
{
    public class ApiRequestDailyStatsResponse
    {
        public DateOnly DateFrom { get; set; }
        public DateOnly DateTo { get; set; }
        public string? Endpoint { get; set; }
        public string? RouteTemplate { get; set; }
        public string? Method { get; set; }
        public List<ApiRequestDailyStatsPointResponse> Items { get; set; } = new();
    }
}
