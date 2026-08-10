using EbayClone.dto.Payment.request;
using EbayClone.dto.Payment.response;
using EbayClone.Model;

namespace EbayClone.Mapper
{
    public static class PaymentMapper
    {
        public static PaymentResponseDto ToPaymentResponse(Payment payment)
        {
            return new PaymentResponseDto
            {
                PaymentId = payment.Id,
                OrderId = payment.OrderId,
                Amount = payment.Amount,
                Method = payment.Method,
                Status = payment.Status,
                PaidAt = payment.PaidAt
            };
        }
    }
}
