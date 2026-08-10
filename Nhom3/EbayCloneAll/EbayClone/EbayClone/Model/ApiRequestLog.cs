using System.ComponentModel.DataAnnotations;

namespace EbayClone.Models
{
    public class ApiRequestLog
    {
        [Key]
        public long Id { get; set; }

        [MaxLength(64)]
        public string TraceId { get; set; } = string.Empty;

        public DateTime CreatedAtUtc { get; set; }

        [MaxLength(16)]
        public string Method { get; set; } = string.Empty;

        [MaxLength(256)]
        public string RouteTemplate { get; set; } = string.Empty;

        [MaxLength(512)]
        public string Path { get; set; } = string.Empty;

        public int StatusCode { get; set; }
        public int DurationMs { get; set; }
        public int? UserId { get; set; }

        [MaxLength(64)]
        public string? IpAddress { get; set; }

        [MaxLength(512)]
        public string? UserAgent { get; set; }

        [MaxLength(256)]
        public string? ExceptionType { get; set; }

        [MaxLength(64)]
        public string? ErrorCode { get; set; }

        public bool IsSlowRequest { get; set; }
    }
}
