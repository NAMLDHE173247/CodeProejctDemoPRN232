using System.Collections.Generic;

namespace EbayClone.dto.Analystic
{
    public class UserDistributionAnalyticsResponseDto
    {
        public List<string> Labels { get; set; }
        public List<UserDistributionDatasetDto> Datasets { get; set; }
        public Dictionary<string, UserStatusSubDistributionDto> SubDistributions { get; set; }
    }

    public class UserDistributionDatasetDto
    {
        public string Label { get; set; }
        public List<int> Data { get; set; }
    }

    public class UserStatusSubDistributionDto
    {
        public List<string> Labels { get; set; }
        public List<int> Data { get; set; }
    }
}

