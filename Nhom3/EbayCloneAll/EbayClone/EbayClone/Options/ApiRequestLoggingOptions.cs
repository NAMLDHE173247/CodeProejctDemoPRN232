namespace EbayClone.Options
{
    public class ApiRequestLoggingOptions
    {
        public bool Enabled { get; set; } = true;
        public bool OnlyLogApiRequests { get; set; } = true;
        public string ApiPathPrefix { get; set; } = "/api";
        public bool SkipOptionsRequests { get; set; } = true;

        public int BufferCapacity { get; set; } = 20_000;
        public int FlushBatchSize { get; set; } = 500;
        public int FlushIntervalMs { get; set; } = 500;
        public int WorkerEmptyDelayMs { get; set; } = 200;

        public int SlowRequestThresholdMs { get; set; } = 1_000;

        public bool PersistClientErrors { get; set; } = true;
        public bool PersistServerErrors { get; set; } = true;
        public bool PersistSlowRequests { get; set; } = true;
        public bool PersistRawSuccessRequests { get; set; } = false;
        public double SuccessRequestSampleRate { get; set; } = 0;

        public bool CaptureIpAddress { get; set; } = true;
        public bool CaptureUserAgent { get; set; } = true;
        public int MaxTrackedPathLength { get; set; } = 512;
        public int MaxUserAgentLength { get; set; } = 512;

        public List<string> ExcludedPathPrefixes { get; set; } = new()
        {
            "/swagger",
            "/hubs"
        };
    }
}
