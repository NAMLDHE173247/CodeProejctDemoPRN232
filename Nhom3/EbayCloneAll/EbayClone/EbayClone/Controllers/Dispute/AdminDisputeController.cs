using EbayClone.Constants;
using EbayClone.dto;
using EbayClone.dto.DisputeManagement.request;
using EbayClone.dto.DisputeManagement.response;
using EbayClone.Mapper;
using EbayClone.Queue;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace EbayClone.Controllers.Dispute
{
    [Route("api/admin/disputes")]
    [ApiController]
    [Authorize(Roles = AppRoles.SuperAdminOrSupport)]
    public class AdminDisputeController : ControllerBase
    {
        private readonly IDisputeService _disputeService;

        public AdminDisputeController(IDisputeService disputeService)
        {
            _disputeService = disputeService;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponse<List<AdminDisputeListResponse>>>> GetDisputes()
        {
            var disputes = await _disputeService.GetDisputeListAsync();
            var data = DisputeMapper.ToAdminListResponse(disputes);

            return Ok(new ApiResponse<List<AdminDisputeListResponse>>
            {
                Status = Success.GET_DISPUTES.Status,
                Code = Success.GET_DISPUTES.Code,
                Data = data
            });
        }
        [HttpPost("{id}/refund")]
        public async Task<ActionResult<ApiResponse<object>>> ResolveRefund(
            int id,
            [FromBody] AdminResolveDisputeRequest request)
        {
            var result = await _disputeService.RefundDisputeAsync(id, request);
            if (!result) return BadRequest(new { Message = "Could not process refund." });

            return Ok(new ApiResponse<object>
            {
                Status = Success.DISPUTE_REFUNDED.Status,
                Code = Success.DISPUTE_REFUNDED.Code,
                Data = new { DisputeId = id }
            });
        }
        [HttpPost("{id}/release")]
        public async Task<ActionResult<ApiResponse<object>>> ResolveRelease(
            int id,
            [FromBody] AdminResolveDisputeRequest request)
        {
            var result = await _disputeService.ReleaseDisputeAsync(id, request);
            if (!result) return BadRequest(new { Message = "Could not release funds." });

            return Ok(new ApiResponse<object>
            {
                Status = Success.DISPUTE_RELEASED.Status,
                Code = Success.DISPUTE_RELEASED.Code,
                Data = new { DisputeId = id }
            });
        }
        [HttpPost("test-mass-notification")]
        public async Task<ActionResult<ApiResponse<object>>> TestMassNotification(
            [FromServices] NotificationChannelQueue queue)
        {
            await queue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { 1, 2, 3 },
                Title = "Chương trình Khuyến mãi Lớn",
                Content = "Chúc mừng bạn đã nhận được Voucher giảm giá 50%!",
                SendEmail = true
            });

            return Ok(new ApiResponse<object>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = new { Message = "Mass notification queued for 3 users successfully." }
            });
        }

        [HttpPost("test-send-email")]
        public async Task<ActionResult<ApiResponse<object>>> TestSendEmail(
            [FromServices] IEmailService emailService)
        {
            var toEmail = "ngovancuong178@gmail.com";
            var subject = "Test Email từ EbayClone";
            var body = "Đây là email test gửi từ hệ thống EbayClone. Nếu bạn nhận được email này, cấu hình SMTP đã hoạt động đúng!";

            await emailService.SendAsync(toEmail, subject, body);

            return Ok(new ApiResponse<object>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = new { Message = $"Test email sent to {toEmail} successfully." }
            });
        }
        [HttpPost("test-muti-email")]
        public async Task<ActionResult<ApiResponse<object>>> TestSendMutiEmail(
            [FromServices] IEmailService emailService)
        {
            List<string> emails = new List<string> { "ngovancuong178@gmail.com", "hieple100704@gmail.com"};
            var subject = "Test Email từ EbayClone";
            var body = "Đây là email test gửi từ hệ thống EbayClone. Nếu bạn nhận được email này, cấu hình SMTP đã hoạt động đúng!";

            await emailService.SendBulkAsync(emails, subject, body);

            return Ok(new ApiResponse<object>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = new { Message = $"Test email sent to successfully." }
            });
        }

    }
}
