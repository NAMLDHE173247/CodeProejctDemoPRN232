namespace EbayClone.dto.Payment.request
{
    public class CreatePaymentRequestDto
    {
        public int OrderId { get; set; }
        public decimal Amount { get; set; }
        public string Method { get; set; } = "VNPAY";
    }
}
