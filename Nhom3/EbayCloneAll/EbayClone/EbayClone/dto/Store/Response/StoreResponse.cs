namespace EbayClone.dto.Store.Response
{
    public class StoreResponse
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string AvatarUrl { get; set; }
        public string BackgroundUrl { get; set; }
        public string isOfficial { get; set; }
        public decimal Revenue { get; set; }
        public bool IsTopRated { get; set; }
        public bool IsAboveStandard {  get; set; }
        public DateTime CreatedAt { get; set; }
        public double DefectRate { get; set; }
        public double LateRate { get; set; }
        public double UnresolvedRate { get; set; }
        public int ItemsSold { get; set; }
        public int ActiveDisputes { get; set; }
    }
}
