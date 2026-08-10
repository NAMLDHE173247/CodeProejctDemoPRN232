namespace EbayClone.dto.ApiRequestTelemetry
{
    public class ApiEndpointRankingResponse
    {
        public DateOnly DateFrom { get; set; }
        public DateOnly DateTo { get; set; }
        public string? Method { get; set; }
        public List<ApiEndpointRankingItemResponse> Items { get; set; } = new();
    }
}
