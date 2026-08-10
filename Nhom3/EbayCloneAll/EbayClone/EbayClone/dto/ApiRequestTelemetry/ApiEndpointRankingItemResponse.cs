namespace EbayClone.dto.ApiRequestTelemetry
{
    public class ApiEndpointRankingItemResponse
    {
        public string Endpoint { get; set; } = string.Empty;
        public long TotalRequests { get; set; }
        public long SlowRequests { get; set; }
        public long ClientErrorRequests { get; set; }
        public long ServerErrorRequests { get; set; }
        public long ErrorRequests { get; set; }
        public double AvgDurationMs { get; set; }
        public int MaxDurationMs { get; set; }
    }
}
