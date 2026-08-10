using System.Security.Claims;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.Checkout.response;
using EbayClone.Mapper;
using EbayClone.Services.Imp;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.Checkout
{
    [Route("api/checkout")]
    [ApiController]
    [Authorize]
    public class CheckoutController : ControllerBase
    {
        private readonly ICheckoutService checkoutService;
        private readonly IOrderItemService orderItemService;
        private readonly ITrackingService _trackingService;
        public CheckoutController(
            ICheckoutService checkoutService,
            IOrderItemService orderItemService,
            ITrackingService trackingService)
        {
            this.checkoutService = checkoutService;
            this.orderItemService = orderItemService;
            _trackingService = trackingService;
        }
        [HttpPost]
        public async Task<ActionResult<ApiResponse<CheckoutSummaryDto>>> Checkout()
        {
            int buyerId = int.Parse(
                User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? throw new AppException(Constants.Fail.FAIL_GET_ORDER)
            );
            var summary = await checkoutService.CheckoutAsync(buyerId);
            _ = _trackingService.TrackClickCheckout(cartValue: summary.GrandTotal);
            _ = _trackingService.TrackViewCheckout();

            return Ok(new ApiResponse<CheckoutSummaryDto>
            {
                Status = Success.GET_ORDER_CONFIRM_DETAIL.Status, 
                Code = Success.GET_ORDER_CONFIRM_DETAIL.Code,
                Data = summary
            });
        }
    }
}
