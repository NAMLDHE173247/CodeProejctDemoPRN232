using System.Collections.Generic;

namespace EbayClone.dto.UserManagement.Response
{
    public class SellerPerformanceDto
    {
        public int DefectOrders { get; set; }
        public double DefectRate { get; set; }
        public int LateOrders { get; set; }
        public double LateRate { get; set; }
        public int UnresolvedOrders { get; set; }
        public double UnresolvedRate { get; set; }
        public List<StorePerformanceDto> StoreMetrics { get; set; } = new();
    }
}
