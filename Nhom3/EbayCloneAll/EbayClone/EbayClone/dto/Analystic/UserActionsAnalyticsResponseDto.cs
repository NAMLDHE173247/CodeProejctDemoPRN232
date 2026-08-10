using System.Collections.Generic;

namespace EbayClone.dto.Analystic
{
    public class UserActionsAnalyticsResponseDto
    {
        public List<string> Labels { get; set; }
        public List<UserActionsAnalyticsDatasetDto> Datasets { get; set; }
    }

    public class UserActionsAnalyticsDatasetDto
    {
        public string Id { get; set; }
        public string Label { get; set; }
        public List<double> Data { get; set; }
    }
}

