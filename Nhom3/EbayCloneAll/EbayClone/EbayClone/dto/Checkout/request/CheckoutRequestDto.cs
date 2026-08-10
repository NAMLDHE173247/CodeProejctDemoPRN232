namespace EbayClone.dto.Checkout.request
{
    public class CheckoutRequestDto
    {
        public int UserId { get; set; }
        public List<CheckoutItemDto> Items { get; set; }
        public string PaymentMethod { get; set; }
    }
}
