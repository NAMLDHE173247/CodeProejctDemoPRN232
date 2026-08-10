using System.Globalization;

namespace EbayClone.Helpers
{
    public static class TrackingRedisKeys
    {
        public static string ProductViewDailyKey(DateTime utcDate)
            => $"analytics:product:view:day:{utcDate.ToString("yyyyMMdd", CultureInfo.InvariantCulture)}";
    }
}