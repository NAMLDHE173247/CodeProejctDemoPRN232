namespace EbayClone.dto.UserManagement.Response
{
    public class StorePerformanceDto
    {
        public int StoreId { get; set; }
        public double DefectRate { get; set; }
        public double LateRate { get; set; }
        public double UnresolvedRate { get; set; }
        public int ItemsSold { get; set; }
        public int ActiveDisputes { get; set; }
    }
}
