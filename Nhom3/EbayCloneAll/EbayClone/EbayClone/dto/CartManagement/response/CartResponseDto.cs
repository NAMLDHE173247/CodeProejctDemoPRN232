namespace EbayClone.dto.CartManagement.response
{
    public class CartResponseDto
    {
        public int CartId { get; set; }
        public int BuyerId { get; set; }
        public long TotalItems { get; set; }
        public int TotalQuantity { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
        public List<CartItemResponseDto> Items { get; set; }
        public decimal Total { get; set; }
    }
}
