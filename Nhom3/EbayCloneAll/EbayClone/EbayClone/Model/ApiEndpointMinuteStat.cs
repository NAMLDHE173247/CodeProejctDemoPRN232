namespace EbayClone.Models
{
    public class ApiEndpointMinuteStat
    {
        public DateTime BucketStartUtc { get; set; }
        public string Method { get; set; } = string.Empty;
        public string RouteTemplate { get; set; } = string.Empty;
        public long RequestCount { get; set; }
        public long SuccessCount { get; set; }
        public long ClientErrorCount { get; set; }
        public long ServerErrorCount { get; set; }
        public long SlowCount { get; set; }
        public long TotalDurationMs { get; set; }
        public int MaxDurationMs { get; set; }
    }
}
