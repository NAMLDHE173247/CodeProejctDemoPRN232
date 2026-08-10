namespace EbayClone.Models
{
    public class ApiRequestTelemetryItem
    {
        public string TraceId { get; set; } = string.Empty;
        public DateTime CreatedAtUtc { get; set; }
        public string Method { get; set; } = string.Empty;
        public string RouteTemplate { get; set; } = string.Empty;
        public string Path { get; set; } = string.Empty;
        public int StatusCode { get; set; }
        public int DurationMs { get; set; }
        public int? UserId { get; set; }
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? ExceptionType { get; set; }
        public string? ErrorCode { get; set; }
        public bool IsSlowRequest { get; set; }
    }
}
