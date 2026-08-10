using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.Dispute.Request;
using EbayClone.dto.Dispute.Response;
using EbayClone.Enums;
using EbayClone.Services.Interface;
using EbayClone.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.DisputeBuyerSeller
{
    [Route("api/dispute-buyer-seller-admin")]
    [ApiController]
    [Authorize(Roles = AppRoles.SuperAdminOrSupport)]
    [InternalIpFilter]
    public class DisputeBuyerSellerAdminController : ControllerBase
    {
        private readonly IDisputeBuyerSellerService _disputeService;

        public DisputeBuyerSellerAdminController(IDisputeBuyerSellerService disputeService)
        {
            _disputeService = disputeService;
        }

        private int GetAdminId()
        {
            var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int adminId))
                throw new UnauthorizedAccessException("Admin user not found in token");
            return adminId;
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<DisputeDetailDto>>> GetDisputeDetail(int id)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.GetDisputeDetailAsync(id, adminId);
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

        [HttpGet]
        public async Task<ActionResult<ApiResponse<IEnumerable<DisputeDetailDto>>>> GetAllDisputes()
        {
            try
            {
                var result = await _disputeService.GetAllDisputesAsync();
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

        [HttpPut("{id}/take")]
        public async Task<ActionResult<ApiResponse<object>>> TakeDispute(int id)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.TakeDisputeAsync(id, adminId);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Admin đã nhận xử lý tranh chấp." }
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

        [HttpPut("{id}/request-evidence")]
        public async Task<ActionResult<ApiResponse<object>>> RequestMoreEvidence(int id, [FromBody] AdminDecisionRequestDto request)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.RequestMoreEvidenceAsync(id, adminId, request.Decision, request.TargetUser);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Yêu cầu thêm bằng chứng đã được gửi." }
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
        /// Admin đưa ra quyết định duyệt — Status chuyển sang "AdminDecisionMade"
        /// để Buyer có thể chọn chấp nhận hoặc tiếp tục tranh chấp.
        /// </summary>
        [HttpPut("{id}/approve")]
        public async Task<ActionResult<ApiResponse<object>>> ApproveDispute(int id, [FromBody] AdminDecisionRequestDto request)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.ApproveDisputeAsync(id, adminId, request.Decision);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Admin đã đưa ra quyết định. Buyer có thể chọn chấp nhận hoặc tiếp tục." }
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

        [HttpPut("{id}/reject")]
        public async Task<ActionResult<ApiResponse<object>>> RejectDispute(int id, [FromBody] AdminDecisionRequestDto request)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.RejectDisputeAsync(id, adminId, request.Decision);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Admin đã từ chối tranh chấp." }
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

        [HttpPut("{id}/review-appeal")]
        public async Task<ActionResult<ApiResponse<object>>> ReviewAppeal(int id)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.ReviewAppealAsync(id, adminId);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Admin đang xem xét kháng cáo." }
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

        [HttpPut("{id}/approve-appeal")]
        public async Task<ActionResult<ApiResponse<object>>> ApproveAppeal(int id, [FromBody] AdminDecisionRequestDto request)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.ApproveAppealAsync(id, adminId, request.Decision);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Kháng cáo đã được duyệt." }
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

        [HttpPut("{id}/reject-appeal")]
        public async Task<ActionResult<ApiResponse<object>>> RejectAppeal(int id, [FromBody] AdminDecisionRequestDto request)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.RejectAppealAsync(id, adminId, request.Decision);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_CREATED.Status,
                    Code = Success.DISPUTE_CREATED.Code,
                    Data = new { Success = result, Message = "Kháng cáo đã bị từ chối." }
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
        /// Admin thực hiện hành động trên đơn hàng sau khi xử lý tranh chấp.
        /// Action: 1=RejectBuyerRefund, 2=ApproveBuyerRefund, 3=CancelOrder,
        ///         4=ForceCompleteOrder, 5=ReleaseSellerPayment, 6=ApplySellerPenalty, 7=RemoveSellerPenalty
        /// </summary>
        [HttpPost("{id}/handle-order-action")]
        public async Task<ActionResult<ApiResponse<object>>> HandleOrderAction(int id, [FromBody] HandleOrderActionRequestDto request)
        {
            try
            {
                var adminId = GetAdminId();
                var result = await _disputeService.HandleDisputeOrderActionAsync(id, adminId, request.Action, request.Note);
                return Ok(new ApiResponse<object>
                {
                    Status = Success.DISPUTE_ORDER_ACTION_EXECUTED.Status,
                    Code = Success.DISPUTE_ORDER_ACTION_EXECUTED.Code,
                    Data = new { Success = result, Action = request.Action.ToString(), Message = $"Hành động '{request.Action}' đã được thực hiện." }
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
