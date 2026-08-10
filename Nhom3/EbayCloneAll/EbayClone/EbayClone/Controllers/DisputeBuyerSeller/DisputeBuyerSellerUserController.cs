using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.Dispute.Request;
using EbayClone.dto.Dispute.Response;
using EbayClone.dto.DisputeBuyerSeller.Request;
using EbayClone.Enums;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.DisputeBuyerSeller
{
    [Route("api/dispute-buyer-seller")]
    [ApiController]
    [Authorize]
    public class DisputeBuyerSellerUserController : ControllerBase
    {
        private readonly IDisputeBuyerSellerService _disputeService;
        private readonly ITrackingService _trackingService;

        public DisputeBuyerSellerUserController(
            IDisputeBuyerSellerService disputeService,
            ITrackingService trackingService)
        {
            _disputeService = disputeService;
            _trackingService = trackingService;
        }

        private int GetUserId()
        {
            var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
                throw new UnauthorizedAccessException("User not found in token");
            return userId;
        }

        // ─────────────────────────────────────────────────────────
        // BUYER ACTIONS
        // ─────────────────────────────────────────────────────────

        [HttpPost("create")]
        public async Task<ActionResult<ApiResponse<object>>> CreateDispute([FromBody] CreateDisputeRequestDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.CreateDisputeAsync(userId, request);
                _ = _trackingService.TrackOpenDispute(
                    request.OrderId,
                    request.Reason,
                    request.DisputeType);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = true, Message = "Tranh chấp đã được tạo thành công.", Dispute = result }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Buyer phản hồi tranh chấp bị treo đơn (ItemNotReceived):
        /// Choice = 1 (ContinueWaiting) hoặc 2 (RequestRefund).
        /// </summary>
        [HttpPut("{id}/buyer-respond")]
        public async Task<ActionResult<ApiResponse<object>>> BuyerRespond(int id, [FromBody] BuyerRespondDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.BuyerRespondAsync(id, userId, request.Choice);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.BUYER_RESPONDED.Status,
                    Code = Success.BUYER_RESPONDED.Code,
                    Data = new { Success = result, Choice = request.Choice.ToString(), Message = "Phản hồi của bạn đã được ghi nhận." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Buyer leo thang lên Admin sau khi 3 ngày Seller không giải quyết.
        /// </summary>
        [HttpPut("{id}/escalate")]
        public async Task<ActionResult<ApiResponse<object>>> EscalateToAdmin(int id)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.EscalateToAdminAsync(id, userId);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_ESCALATED_TO_ADMIN.Status,
                    Code = Success.DISPUTE_ESCALATED_TO_ADMIN.Code,
                    Data = new { Success = result, Message = "Tranh chấp đã được leo thang lên Admin." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Buyer chọn chấp nhận hoặc tiếp tục tranh chấp sau quyết định của Admin.
        /// Choice = 1 (AcceptResolution) hoặc 2 (ContinueDispute).
        /// </summary>
        [HttpPut("{id}/choose-escalation")]
        public async Task<ActionResult<ApiResponse<object>>> ChooseEscalation(int id, [FromBody] BuyerEscalationDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.BuyerChooseEscalationAsync(id, userId, request.Choice, request.Note);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.BUYER_ESCALATION_CHOSEN.Status,
                    Code = Success.BUYER_ESCALATION_CHOSEN.Code,
                    Data = new { Success = result, Choice = request.Choice.ToString(), Message = "Lựa chọn của bạn đã được ghi nhận." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        // ─────────────────────────────────────────────────────────
        // SELLER ACTIONS
        // ─────────────────────────────────────────────────────────

        /// <summary>
        /// Seller cung cấp thông tin tracking trong 3 ngày (ItemNotReceived).
        /// </summary>
        [HttpPut("{id}/seller-tracking")]
        public async Task<ActionResult<ApiResponse<object>>> SellerProvideTracking(int id, [FromBody] SellerProvideTrackingDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.SellerProvideTrackingAsync(id, userId, request);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.SELLER_TRACKING_PROVIDED.Status,
                    Code = Success.SELLER_TRACKING_PROVIDED.Code,
                    Data = new { Success = result, Message = "Thông tin tracking đã được cập nhật." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Seller gửi sản phẩm thay thế (ItemNotReceived).
        /// </summary>
        [HttpPut("{id}/seller-replacement")]
        public async Task<ActionResult<ApiResponse<object>>> SellerSendReplacement(int id, [FromBody] AdminDecisionRequestDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.SellerSendReplacementAsync(id, userId, request.Decision);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.SELLER_REPLACEMENT_SENT.Status,
                    Code = Success.SELLER_REPLACEMENT_SENT.Code,
                    Data = new { Success = result, Message = "Xác nhận gửi hàng thay thế đã được ghi nhận." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Seller liên hệ trực tiếp Buyer (ghi chú trong hệ thống).
        /// </summary>
        [HttpPost("{id}/seller-contact")]
        public async Task<ActionResult<ApiResponse<object>>> SellerContactBuyer(int id, [FromBody] SellerContactBuyerDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.SellerContactBuyerAsync(id, userId, request.Message);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Tin nhắn liên hệ đã được gửi." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Buyer liên hệ trực tiếp Seller (ghi chú trong hệ thống).
        /// </summary>
        [HttpPost("{id}/buyer-contact")]
        public async Task<ActionResult<ApiResponse<object>>> BuyerContactSeller(int id, [FromBody] SellerContactBuyerDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.BuyerContactSellerAsync(id, userId, request.Message);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Tin nhắn liên hệ đã được gửi." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Upload ảnh cho tranh chấp (lưu vào wwwroot/uploads/disputes)
        /// </summary>
        [HttpPost("upload-image")]
        public async Task<ActionResult<ApiResponse<object>>> UploadImage(Microsoft.AspNetCore.Http.IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                    return BadRequest(new ApiResponse<object> { Code = 400, Status = "File trống." });

                var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
                var extension = System.IO.Path.GetExtension(file.FileName).ToLower();
                if (!System.Linq.Enumerable.Contains(allowedExtensions, extension))
                    return BadRequest(new ApiResponse<object> { Code = 400, Status = "Định dạng file không hơp lệ." });

                var folderPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", "uploads", "disputes");
                if (!System.IO.Directory.Exists(folderPath))
                    System.IO.Directory.CreateDirectory(folderPath);

                var fileName = Guid.NewGuid().ToString() + extension;
                var filePath = System.IO.Path.Combine(folderPath, fileName);

                using (var stream = new System.IO.FileStream(filePath, System.IO.FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                var url = $"/uploads/disputes/{fileName}";
                return Ok(new ApiResponse<object>
                {
                    Status = "Success",
                    Code = 200,
                    Data = new { Url = url, Message = "Upload thành công" }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Seller phản hồi yêu cầu hoàn tiền (ItemNotAsDescribed):
        /// từ chối, khấu trừ một phần, hoặc chấp nhận, hoặc cung cấp bằng chứng gửi hàng.
        /// </summary>
        [HttpPut("{id}/seller-refund-response")]
        public async Task<ActionResult<ApiResponse<object>>> SellerRefundResponse(int id, [FromBody] SellerRefundResponseDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.SellerRefundResponseAsync(id, userId, request);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.SELLER_REFUND_RESPONDED.Status,
                    Code = Success.SELLER_REFUND_RESPONDED.Code,
                    Data = new { Success = result, Message = "Phản hồi của Seller đã được xử lý." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        // ─────────────────────────────────────────────────────────
        // SHARED ACTIONS
        // ─────────────────────────────────────────────────────────

        [HttpPost("{id}/evidence")]
        public async Task<ActionResult<ApiResponse<object>>> AddEvidence(int id, [FromBody] AddEvidenceRequestDto request)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.AddEvidenceAsync(id, userId, request);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Bằng chứng đã được thêm." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        [HttpPut("{id}/cancel")]
        public async Task<ActionResult<ApiResponse<object>>> CancelDispute(int id)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.CancelDisputeAsync(id, userId);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Tranh chấp đã được hủy." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        /// <summary>
        /// Đóng yêu cầu trả hàng nếu Buyer không trả hàng trong 15 ngày.
        /// </summary>
        [HttpPut("{id}/close-return")]
        public async Task<ActionResult<ApiResponse<object>>> CloseReturnRequest(int id)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.CloseReturnRequestAsync(id, userId);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_RETURN_CLOSED.Status,
                    Code = Success.DISPUTE_RETURN_CLOSED.Code,
                    Data = new { Success = result, Message = "Yêu cầu trả hàng đã đóng — Buyer được bảo vệ hoàn toàn." }
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponse<IEnumerable<DisputeDetailDto>>>> GetMyDisputes()
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.GetMyDisputesAsync(userId);
                return Ok(new ApiResponse<IEnumerable<DisputeDetailDto>>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = result
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<DisputeDetailDto>>> GetDisputeDetail(int id)
        {
            try
            {
                var userId = GetUserId();
                var result = await _disputeService.GetDisputeDetailAsync(id, userId);
                return Ok(new ApiResponse<DisputeDetailDto>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = result
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }

        [HttpGet("{id}/logs")]
        public async Task<ActionResult<ApiResponse<IEnumerable<DisputeLogDto>>>> GetDisputeLogs(int id)
        {
            try
            {
                var result = await _disputeService.GetDisputeLogsAsync(id);
                return Ok(new ApiResponse<IEnumerable<DisputeLogDto>>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = result
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object> { Code = 500, Status = "Internal Server Error: " + ex.Message });
            }
        }
    }
}
