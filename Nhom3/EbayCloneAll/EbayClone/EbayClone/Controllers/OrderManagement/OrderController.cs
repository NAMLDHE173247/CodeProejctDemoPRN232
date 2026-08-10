using EbayClone.Constants;
using EbayClone.dto;
using EbayClone.dto.OrderManagement.request;
using EbayClone.dto.OrderManagement.response;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using EbayClone.CustomException;
using EbayClone.Constants;

namespace EbayClone.Controllers.OrderManagement
{
    [Route("api/orders")]
    [ApiController]
    public class OrderController : ControllerBase
    {
        private readonly IOrderService _orderService;
        private readonly ITrackingService _trackingService;

        public OrderController(IOrderService orderService, ITrackingService trackingService)
        {
            _orderService = orderService;
            _trackingService = trackingService;
        }

        [Authorize]
        [HttpGet("awaiting-confirmation")]
        public async Task<ActionResult<ApiResponse<List<OrderResponseDto>>>> GetAwaitingConfirmation()
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.GetOrdersAwaitingConfirmation(userId);
            return Ok(new ApiResponse<List<OrderResponseDto>>
            {
                Status = Success.GET_ORDERS_AWAITING_CONFIRMATION.Status,
                Code = Success.GET_ORDERS_AWAITING_CONFIRMATION.Code,
                Data = result
            });
        }

        [Authorize]
        [HttpGet("history")]
        public async Task<ActionResult<ApiResponse<List<OrderResponseDto>>>> GetOrdersHistory()
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.GetOrdersHistory(userId);
            return Ok(new ApiResponse<List<OrderResponseDto>>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }

        [Authorize]
        [HttpGet("confirm-detail/{orderId}")]
        public async Task<ActionResult<ApiResponse<object>>> GetConfirmDetail(int orderId)
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var role = User.FindFirstValue(ClaimTypes.Role);
            
            object result;
            if (role == "Admin")
            {
                result = await _orderService.GetOrderConfirmDetailForAdmin(orderId);
            }
            else
            {
                result = await _orderService.GetOrderConfirmDetail(orderId, userId);
            }
            
            return Ok(new ApiResponse<object>
            {
                Status = Success.GET_ORDER_CONFIRM_DETAIL.Status,
                Code = Success.GET_ORDER_CONFIRM_DETAIL.Code,
                Data = result
            });
        }

        [Authorize]
        [HttpPost("confirm-receipt")]
        public async Task<ActionResult<ApiResponse<OrderConfirmDetailResponse>>> ConfirmReceipt([FromBody] OrderConfirmRequest request)
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.ConfirmOrderReceipt(request.OrderId, userId);

            return Ok(new ApiResponse<OrderConfirmDetailResponse>
            {
                Status = Success.ORDER_CONFIRMED.Status,
                Code = Success.ORDER_CONFIRMED.Code,
                Data = result
            });
        }
        [Authorize(Roles = "Seller")]
        [HttpGet("seller/pending")]
        public async Task<ActionResult<ApiResponse<List<OrderResponseDto>>>> GetPendingOrdersForSeller()
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.GetPendingOrdersForSeller(userId);
            return Ok(new ApiResponse<List<OrderResponseDto>>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }

        [Authorize(Roles = "Seller")]
        [HttpPost("seller/confirm/{orderId}")]
        public async Task<ActionResult<ApiResponse<OrderConfirmDetailResponse>>> ConfirmOrderShipping(int orderId)
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.ConfirmOrderShipping(orderId, userId);
            return Ok(new ApiResponse<OrderConfirmDetailResponse>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }
        [Authorize(Roles = "Seller")]
        [HttpPost("seller/shipped/{orderId}")]
        public async Task<ActionResult<ApiResponse<OrderConfirmDetailResponse>>> ConfirmOrderShipped(int orderId)
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.ConfirmOrderShipped(orderId, userId);
            return Ok(new ApiResponse<OrderConfirmDetailResponse>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }

        [Authorize(Roles = "Seller")]
        [HttpGet("seller/history")]
        public async Task<ActionResult<ApiResponse<List<OrderResponseDto>>>> GetSellerOrdersHistory()
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.GetSellerOrdersHistory(userId);
            return Ok(new ApiResponse<List<OrderResponseDto>>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }

        [Authorize(Roles = "Seller")]
        [HttpPost("seller/decline/{orderId}")]
        public async Task<ActionResult<ApiResponse<OrderConfirmDetailResponse>>> DeclineOrder(int orderId)
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            var result = await _orderService.CancelOrderBySeller(orderId, userId);
            _ = _trackingService.TrackCancelOrder(orderId, "seller_declined_order", "seller");
            return Ok(new ApiResponse<OrderConfirmDetailResponse>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }

        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        [HttpGet("on-hold-money")]
        public async Task<ActionResult<ApiResponse<OnHoldMoneyReponse>>> GetOnHoldMoney()
        {
            var result = await _orderService.OnHoldMoneyReponse();
            return Ok(new ApiResponse<OnHoldMoneyReponse>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }

        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        [HttpGet("admin/disbursements")]
        public async Task<ActionResult<ApiResponse<EbayClone.dto.common.PagedResult<DisbursementResponseDto>>>> GetDisbursements([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var result = await _orderService.GetDisbursementsAsync(page, pageSize);
            return Ok(new ApiResponse<EbayClone.dto.common.PagedResult<DisbursementResponseDto>>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }
        [Authorize(Roles = "Seller")]
        [HttpPost("seller/ship")]
        public async Task<ActionResult<ApiResponse<UpdateShippedDateDto>>> UpdateOrderShipped([FromQuery] int orderId, [FromQuery] string trackingNumber = "")
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            if (userId == 0 || userId < 0)
            {
                throw new AppException(Constants.Fail.EXPIRE_TOKEN);
            }
            var result = await _orderService.UpdateShippedDateAsync(orderId, trackingNumber);
            return Ok(new ApiResponse<UpdateShippedDateDto>
            {
                Status = "Update Successfully",
                Code = 200,
                Data = result
            });
        }
        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        [HttpGet("admin/all")]
        public async Task<ActionResult<ApiResponse<EbayClone.dto.common.PagedResult<OrderResponseDto>>>> GetOrdersForAdmin([FromQuery] OrderSearchDto dto, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var result = await _orderService.GetOrdersForAdminAsync(dto, page, pageSize);
            return Ok(new ApiResponse<EbayClone.dto.common.PagedResult<OrderResponseDto>>
            {
                Status = "Success",
                Code = 200,
                Data = result
            });
        }
    }
}
