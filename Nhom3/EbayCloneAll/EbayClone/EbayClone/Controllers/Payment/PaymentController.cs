using EbayClone.Constants;
using EbayClone.CustomException;
using System.Security.Claims;
using EbayClone.dto;
using EbayClone.dto.Payment.request;
using EbayClone.dto.Payment.response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Controllers.Payment
{
    [Route("api/payment")]
    [ApiController]
    [Authorize]
    public class PaymentController : ControllerBase
    {
        private readonly IPaymentService _paymentService;
        private readonly ITrackingService _trackingService;
        private readonly SQLServerDBContext _dbContext;
        public PaymentController(
            IPaymentService paymentService,
            ITrackingService trackingService,
            SQLServerDBContext dbContext)
        {
            _paymentService = paymentService;
            _trackingService = trackingService;
            _dbContext = dbContext;
        }
        [HttpPost]
        public async Task<ActionResult<ApiResponse<object>>> CreatePayment([FromBody] CreatePaymentRequestDto dto)
        {
            int buyerId = int.Parse(
                User.FindFirstValue(ClaimTypes.NameIdentifier)
            );

            if (buyerId <= 0)
            {
                throw new AppException(Constants.Fail.EXPIRE_TOKEN);
            }

            _ = _trackingService.TrackConfirmPurchase(
                dto.OrderId > 0 ? dto.OrderId : null,
                dto.Amount);

            var payments = await _paymentService.PayFromCartAsync(
                buyerId,
                dto.Amount,
                dto.Method
            );

            if (!payments.Any())
            {
                throw new AppException(Constants.Fail.FAIL_CREATED_PAYMENT);
            }

            var orderIds = payments
                .Select(p => p.OrderId)
                .Distinct()
                .ToList();

            var orderItems = await _dbContext.OrderItems
                .AsNoTracking()
                .Where(oi => orderIds.Contains(oi.OrderId))
                .Select(oi => new
                {
                    oi.OrderId,
                    oi.ProductId,
                    Amount = oi.UnitPrice * oi.Quantity
                })
                .ToListAsync();

            foreach (var payment in payments)
            {
                _ = _trackingService.TrackPurchaseSuccess(payment.OrderId, payment.Amount);
            }

            foreach (var item in orderItems)
            {
                _ = _trackingService.TrackPurchase(item.ProductId, item.Amount, item.OrderId);
            }

            var responseDtos = payments.Select(p => PaymentMapper.ToPaymentResponse(p)).ToList();
            return Ok(new ApiResponse<List<PaymentResponseDto>>
            {
                Status = Success.PAY_SUCCESS.Status,
                Code = Success.PAY_SUCCESS.Code,
                Data = responseDtos
            });
        }
    }
}
