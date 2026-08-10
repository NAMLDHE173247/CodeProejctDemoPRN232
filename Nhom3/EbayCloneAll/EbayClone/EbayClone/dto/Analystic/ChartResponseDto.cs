using EbayClone.dto.Analystic;

namespace EbayClone.dto.Analystic
{
    public class ChartResponseDto
    {
        public List<string> Labels { get; set; }
        public List<DatasetDto> Datasets { get; set; }
    }
}
