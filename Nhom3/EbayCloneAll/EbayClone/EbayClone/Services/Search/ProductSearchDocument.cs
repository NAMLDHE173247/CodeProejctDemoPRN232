namespace EbayClone.Models.Search
{
    public class ProductSearchDocument
    {
        public int Id { get; set; }

        public string Name { get; set; }

        public string Description { get; set; }

        public string Category { get; set; }

        public string Brand { get; set; }

        public decimal Price { get; set; }

        public string[] Suggest { get; set; }
    }
}