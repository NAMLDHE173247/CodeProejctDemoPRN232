namespace EbayClone.Model
{
    public class ProductSearchKeyword
    {
        public string Keyword { get; set; }
        public int ProductId { get; set; }
        public virtual Product Product { get; set; }
    }
}
