using System.Collections.Generic;

namespace EbayClone.dto.Analystic
{
    public class ReportsAnalyticsResponseDto
    {
        public List<string> Labels { get; set; }
        public List<ReportsAnalyticsDatasetDto> Datasets { get; set; }
    }

    public class ReportsAnalyticsDatasetDto
    {
        public string Id { get; set; }
        public string Label { get; set; }
        public List<double> Data { get; set; }
    }
}

