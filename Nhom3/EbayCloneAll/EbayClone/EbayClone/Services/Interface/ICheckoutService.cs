using EbayClone.dto.Checkout.response;
using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface ICheckoutService
    {
        public Task<CheckoutSummaryDto> CheckoutAsync(int buyerId);
    }
}
