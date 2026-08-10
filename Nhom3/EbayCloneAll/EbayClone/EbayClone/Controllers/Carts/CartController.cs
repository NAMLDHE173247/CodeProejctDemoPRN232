using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.CartManagement.response;
using EbayClone.Mapper;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel;

namespace EbayClone.Controllers.Carts
{
    [Route("api/cart")]
    [ApiController]
    [Authorize]
    public class CartController : ControllerBase
    {
        private readonly ICartService _cartService;
        private readonly ITrackingService _trackingService;

        public CartController(ICartService cartService, ITrackingService trackingService)
        {
            _cartService = cartService;
            _trackingService = trackingService;
        }
        [HttpGet]
        public async Task<ActionResult<ApiResponse<CartResponseDto>>> GetCart([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var buyerIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrEmpty(buyerIdClaim))
                throw new AppException(Constants.Fail.EXPIRE_TOKEN);

            int buyerId = int.Parse(buyerIdClaim);

            var cart = await _cartService.GetCart(buyerId, page, pageSize);
            var dto = CartMapper.ToCartResponseDto(cart, page, pageSize);
            _ = _trackingService.TrackViewCart();
            return Ok(new ApiResponse<CartResponseDto>
            {
                Status = Success.GET_CART.Status,
                Code = Success.GET_CART.Code,
                Data = dto
            });
        }
    }
}
