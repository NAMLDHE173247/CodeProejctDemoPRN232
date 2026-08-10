using StackExchange.Redis;

namespace EbayClone.Helpers
{
    public static class RedisStreamAutoClaimHelper
    {
        public static async Task<(string NextStartId, List<StreamEntry> Entries)> AutoClaimAsync(
            IDatabase db,
            string streamKey,
            string group,
            string consumer,
            int minIdleTimeMs,
            string startId,
            int count)
        {
            var result = await db.ExecuteAsync(
                "XAUTOCLAIM",
                streamKey,
                group,
                consumer,
                minIdleTimeMs,
                startId,
                "COUNT",
                count);

            if (result.IsNull)
            {
                return ("0-0", new List<StreamEntry>());
            }

            var outer = (RedisResult[])result!;
            if (outer.Length < 2)
            {
                return ("0-0", new List<StreamEntry>());
            }

            var nextStartId = (string)outer[0]!;
            var entriesRaw = (RedisResult[])outer[1]!;

            var entries = new List<StreamEntry>(entriesRaw.Length);

            foreach (var entryRaw in entriesRaw)
            {
                var entryArray = (RedisResult[])entryRaw!;
                if (entryArray.Length < 2) continue;

                var entryId = (string)entryArray[0]!;
                var nameValuesRaw = (RedisResult[])entryArray[1]!;

                var nameValues = new List<NameValueEntry>();
                for (int i = 0; i < nameValuesRaw.Length; i += 2)
                {
                    var name = (RedisValue)nameValuesRaw[i]!;
                    var value = i + 1 < nameValuesRaw.Length
                        ? (RedisValue)nameValuesRaw[i + 1]!
                        : RedisValue.Null;

                    nameValues.Add(new NameValueEntry(name, value));
                }

                entries.Add(new StreamEntry(entryId, nameValues.ToArray()));
            }

            return (nextStartId, entries);
        }
    }
}