namespace EbayClone.dto.ProductManagement.Request
{
    public class CreateProductVariantRequest
    {
        public int Id { get; set; }
        public string Name { get; set; } // Ví dụ: "Size L", "Màu Đỏ"
        public decimal Price { get; set; }
        public int Quantity { get; set; }
    }
}
