namespace EbayClone.dto.ApiRequestTelemetry
{
    public class ApiRequestDailyStatsPointResponse
    {
        public DateOnly Date { get; set; }
        public long TotalRequests { get; set; }
        public long SlowRequests { get; set; }
        public long ClientErrorRequests { get; set; }
        public long ServerErrorRequests { get; set; }
        public long ErrorRequests { get; set; }
    }
}
