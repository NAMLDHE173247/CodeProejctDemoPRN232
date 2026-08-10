namespace EbayClone.dto.ProductManagement.Response
{
    public class ProductSuggestionDto
    {
        public int ProductId { get; set; }
        public string Name { get; set; }
        public string Thumbnail { get; set; }
        public decimal DisplayPrice { get; set; }
        public int SearchCount { get; set; }
        public int PurchaseCount { get; set; }
        public double Score { get; set; }
    }
}
