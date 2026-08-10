using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface IPaymentService
    {
        Task<List<Payment>> PayFromCartAsync(
            int buyerId,
            decimal amount,
            string method);
    }
}
