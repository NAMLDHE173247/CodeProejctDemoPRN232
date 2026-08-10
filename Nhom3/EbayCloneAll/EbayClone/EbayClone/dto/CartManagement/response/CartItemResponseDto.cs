namespace EbayClone.dto.CartManagement.response
{
    public class CartItemResponseDto
    {
        public int CartItemId { get; set; }

        public int ProductId { get; set; }
        public string ProductName { get; set; }
        public string ProductImage { get; set; }

        public int ProductVariantId { get; set; }
        public string VariantName { get; set; }
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
        public decimal SubTotal { get; set; }
    }
}
