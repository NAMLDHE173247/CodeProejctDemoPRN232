namespace EbayClone.Options
{
    public class TrackingOptions
    {
        public string StreamKey { get; set; } = "tracking:stream";
        public string DeadLetterStreamKey { get; set; } = "tracking:stream:dlq";
        public string ConsumerGroup { get; set; } = "tracking-group";

        public long StreamMaxLength { get; set; } = 1_000_000;

        public int ProducerBufferCapacity { get; set; } = 20_000;
        public int ProducerFlushBatchSize { get; set; } = 500;
        public int ProducerFlushIntervalMs { get; set; } = 50;
        public bool ProducerFallbackDirectToRedisWhenBufferFull { get; set; } = true;

        public int ReadBatchSize { get; set; } = 500;
        public int PersistBatchSize { get; set; } = 500;
        public int EmptyDelayMs { get; set; } = 200;
        public int ClaimIdleMs { get; set; } = 60_000;
        public int MaxDeliveryCountBeforeDlq { get; set; } = 10;
        public string FailureCounterKeyPrefix { get; set; } = "tracking:failcnt";
        public int FailureCounterTtlHours { get; set; } = 24;

        public int MaxConcurrentDbWritesPerProcess { get; set; } = 4;
        public int DbWriteCooldownMs { get; set; } = 25;

        public int TrendingWindowDays { get; set; } = 7;
        public int AnalyticsKeyTtlDays { get; set; } = 8;
    }
}
