using System.Security.Claims;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.CartManagement.request;
using EbayClone.dto.CartManagement.response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Services.Imp;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.Carts
{
    [Route("api/items")]
    [ApiController]
    public class CartItemsController : ControllerBase
    {
        private readonly ICartItemService cartItemService;
        private readonly IProductVariantService productVariantService;   
        private readonly ICartService cartService;
        private readonly ITrackingService _trackingService;
        public CartItemsController(
    ICartItemService cartItemService,
    IProductVariantService productVariantService,
    ICartService cartService,
    ITrackingService trackingService) 
        {
            this.cartItemService = cartItemService;
            this.productVariantService = productVariantService;
            this.cartService = cartService;

            _trackingService = trackingService; 
        }
 
        [HttpPost]
        public async Task<ActionResult<ApiResponse<CartResponseDto>>> AddItem([FromBody] AddItemRequestDto dto)
        {
            int buyerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var variant = await productVariantService.GetVariantOrThrowAsync(dto.ProductVariantId);
            if (variant == null)
            {
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);
            }
            var cart = await cartService.GetOrCreateCart(buyerId);
            await cartItemService.AddOrUpdateItemAsync(
                cart, 
                dto.ProductVariantId,
                1
                );
            _ = _trackingService.TrackAddToCart(
                        variant.ProductId,
                        1,
                        price: variant.Price
                    );
          
            cart = await cartService.GetCart(buyerId);

            return Ok(new ApiResponse<CartResponseDto>
            {
                Status = Success.ADD_TO_CART.Status,
                Code = Success.ADD_TO_CART.Code,
                Data = CartMapper.ToCartResponseDto(cart)
            });
        }
        // Update Items
        [HttpPut]
        public async Task<ActionResult<ApiResponse<CartResponseDto>>> UpdateItem(int variantId, [FromBody] UpdateCartItemRequestDto dto)
        {
            if (dto.Quanity < 0)
            {
                throw new AppException(Constants.Fail.PRICE_LESS_THAN_0); // Using standard bad request or 0 price.
            }

            int buyerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var cart = await cartService.GetCart(buyerId);
            
            if(cart == null)
            {
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);
            }

            var existingItem = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId && i.isActive);

            if (dto.Quanity == 0)
            {
                await cartItemService.RemoveItemAsync(cart, variantId);
                await cartService.SaveAsync();
                if (existingItem?.ProductVariant != null)
                {
                    _ = _trackingService.TrackRemoveFromCart(
                        existingItem.ProductVariant.ProductId,
                        existingItem.Quantity);
                }
                cart = await cartService.GetCart(buyerId);
            }
            else 
            {
                var variant = await productVariantService.GetVariantOrThrowAsync(variantId);
                if (variant == null)
                {
                    throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);
                }
                
                productVariantService.ValidateQuantity(dto.Quanity, variant); 
                
                await cartItemService.UpdateItemQuantityAsync(cart, variantId, dto.Quanity);
                await cartService.SaveAsync();
                cart = await cartService.GetCart(buyerId);
            }

            return Ok(new ApiResponse<CartResponseDto>
            {
                Status = Success.UPDATE_CART.Status,
                Code = Success.UPDATE_CART.Code,
                Data = CartMapper.ToCartResponseDto(cart)
            });
        }
        [HttpPatch("subtract")]
        public async Task<ActionResult<ApiResponse<CartResponseDto>>> SubtractItem(int variantId)
        {
            int buyerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var cart = await cartService.GetCart(buyerId);
            if (cart == null)
            {
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);
            }

            await cartItemService.SubtractItemAsync(cart, variantId);
            await cartService.SaveAsync();
            cart = await cartService.GetCart(buyerId);

            return Ok(new ApiResponse<CartResponseDto>
            {
                Status = Success.UPDATE_CART.Status,
                Code = Success.UPDATE_CART.Code,
                Data = CartMapper.ToCartResponseDto(cart)
            });
        }

        ////Remove items
        [HttpDelete]
        public async Task<ActionResult<ApiResponse<CartResponseDto>>> RemoveItem(int variantId)
        {
            int buyerId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var cart = await cartService.GetCart(buyerId);
            if (cart == null)
            {
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);
            }

            var existingItem = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId && i.isActive);
            await cartItemService.RemoveItemAsync(cart, variantId);
            await cartService.SaveAsync();
            if (existingItem?.ProductVariant != null)
            {
                _ = _trackingService.TrackRemoveFromCart(
                    existingItem.ProductVariant.ProductId,
                    existingItem.Quantity);
            }
            cart = await cartService.GetCart(buyerId);
            return Ok(new ApiResponse<CartResponseDto>
            {
                Status= Success.DELETE_CART.Status,
               Code= Success.DELETE_CART.Code,
                Data = CartMapper.ToCartResponseDto(cart)
            });
        }

    }
}
