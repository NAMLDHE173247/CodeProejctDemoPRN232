using EbayClone.Constants;
using EbayClone.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using EbayClone.dto;
using EbayClone.dto.safety;
using EbayClone.Services.Interface;

namespace EbayClone.Controllers
{
    [Route("api/admin-safety")]
    [ApiController]
    [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
    [InternalIpFilter]
    public class AdminSafetyController : ControllerBase
    {
        private readonly ISellerTrustSafetyService _svc;

        public AdminSafetyController(ISellerTrustSafetyService svc)
        {
            _svc = svc;
        }

        private int GetAdminId()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.Parse(idStr);
        }

        [HttpGet("cases")]
        public async Task<ActionResult<ApiResponse<List<SellerCaseDto>>>> GetCases(
            [FromQuery] string status = "Open",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var cases = await _svc.AdminGetCasesAsync(status, page, pageSize);

            var data = cases.Select(c => new SellerCaseDto
            {
                Id = c.Id,
                SellerId = c.SellerId,
                SellerName = c.Seller?.Name ?? "",
                Status = c.Status,
                Severity = c.Severity,
                Category = c.Category,
                Summary = c.Summary,
                EvidenceJson = c.EvidenceJson,
                RecommendedAction = c.RecommendedAction,
                HasAppeal = c.HasAppeal,
                AppealStep = c.AppealStep,
                AppealText = c.AppealText,
                InquiryJson = c.InquiryJson,
                ResponseJson = c.ResponseJson,
                CreatedAt = c.CreatedAt
            }).ToList();

            return Ok(new ApiResponse<List<SellerCaseDto>> { Data = data });
        }

        [HttpGet("cases/{caseId}")]
        public async Task<ActionResult<ApiResponse<SellerCaseDto>>> GetCaseDetail([FromRoute] int caseId)
        {
            var c = await _svc.AdminGetCaseDetailAsync(caseId);
            if (c == null) return NotFound();

            var dto = new SellerCaseDto
            {
                Id = c.Id,
                SellerId = c.SellerId,
                SellerName = c.Seller?.Name ?? "",
                Status = c.Status,
                Severity = c.Severity,
                Category = c.Category,
                Summary = c.Summary,
                EvidenceJson = c.EvidenceJson,
                RecommendedAction = c.RecommendedAction,
                HasAppeal = c.HasAppeal,
                AppealStep = c.AppealStep,
                AppealText = c.AppealText,
                InquiryJson = c.InquiryJson,
                ResponseJson = c.ResponseJson,
                CreatedAt = c.CreatedAt
            };

            return Ok(new ApiResponse<SellerCaseDto> { Data = dto });
        }

        [HttpGet("cases/seller/{sellerId}/active")]
        public async Task<ActionResult<ApiResponse<SellerCaseDto>>> GetActiveCaseBySeller([FromRoute] int sellerId)
        {
            var c = await _svc.GetActiveCaseBySellerAsync(sellerId);
            if (c == null) return Ok(new ApiResponse<SellerCaseDto> { Data = null });

            var dto = new SellerCaseDto
            {
                Id = c.Id,
                SellerId = c.SellerId,
                SellerName = c.Seller?.Name ?? "",
                Status = c.Status,
                Severity = c.Severity,
                Category = c.Category,
                Summary = c.Summary,
                EvidenceJson = c.EvidenceJson,
                RecommendedAction = c.RecommendedAction,
                HasAppeal = c.HasAppeal,
                AppealStep = c.AppealStep,
                AppealText = c.AppealText,
                InquiryJson = c.InquiryJson,
                ResponseJson = c.ResponseJson,
                CreatedAt = c.CreatedAt
            };

            return Ok(new ApiResponse<SellerCaseDto> { Data = dto });
        }

        [HttpPost("cases/{caseId}/review")]
        public async Task<ActionResult<ApiResponse<object>>> ReviewCase([FromRoute] int caseId, [FromBody] AdminReviewCaseRequest req)
        {
            var adminId = GetAdminId();
            await _svc.AdminReviewCaseAsync(caseId, adminId, req.Action, req.AdminNote);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }

        [HttpPost("cases/{caseId}/send-inquiry")]
        public async Task<ActionResult<ApiResponse<object>>> SendInquiry([FromRoute] int caseId, [FromBody] AdminInquiryRequest req)
        {
            var adminId = GetAdminId();
            await _svc.AdminSendInquiryAsync(caseId, adminId, req.InquiryJson);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }

        [HttpPost("scan")]
        public async Task<ActionResult<ApiResponse<object>>> ScanAll([FromQuery] int windowDays = 30)
        {
            var count = await _svc.RunAutoScanAsync(windowDays);
            return Ok(new ApiResponse<object> { Data = new { scanned = count } });
        }

        [HttpPost("users/{userId}/restrict")]
        public async Task<ActionResult<ApiResponse<object>>> RestrictUser([FromRoute] int userId, [FromBody] ManualActionRequest req)
        {
            var adminId = GetAdminId();
            await _svc.AdminRestrictUserAsync(userId, req.Reason, adminId);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }

        [HttpPost("users/{userId}/suspend")]
        public async Task<ActionResult<ApiResponse<object>>> SuspendUser([FromRoute] int userId, [FromBody] ManualActionRequest req)
        {
            var adminId = GetAdminId();
            await _svc.AdminSuspendUserAsync(userId, req.Reason, adminId);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }

        [HttpPost("users/{userId}/activate")]
        public async Task<ActionResult<ApiResponse<object>>> ActivateUser([FromRoute] int userId)
        {
            var adminId = GetAdminId();
            await _svc.AdminActivateUserAsync(userId, adminId);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }
    }

    public class ManualActionRequest
    {
        public string Reason { get; set; } = "";
    }
}