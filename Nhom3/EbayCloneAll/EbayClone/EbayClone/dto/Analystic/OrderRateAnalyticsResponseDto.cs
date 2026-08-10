using System.Collections.Generic;

namespace EbayClone.dto.Analystic
{
    public class OrderRateAnalyticsResponseDto
    {
        public List<string> Labels { get; set; }
        public List<OrderRateAnalyticsDatasetDto> Datasets { get; set; }
    }

    public class OrderRateAnalyticsDatasetDto
    {
        public string Id { get; set; }
        public string Label { get; set; }
        public List<double> Data { get; set; }
    }
}

