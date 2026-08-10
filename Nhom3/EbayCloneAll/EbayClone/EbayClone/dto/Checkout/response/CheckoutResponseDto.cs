using EbayClone.dto.OrderManagement.response;

namespace EbayClone.dto.Checkout.response
{
    public class CheckoutResponseDto
    {
        public int OrderId { get; set; }
        public decimal TotalAmount { get; set; }

        public int Status { get; set; }

        public List<OrderItemResponseDto> Items { get; set; }
    }
}
