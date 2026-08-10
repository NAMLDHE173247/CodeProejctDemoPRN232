using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using EbayClone.dto;
using EbayClone.dto.safety;
using EbayClone.Services.Interface;

namespace EbayClone.Controllers
{
    [Route("api/seller-safety")]
    [ApiController]
    [Authorize(Roles = "Seller")]
    public class SellerSafetyController : ControllerBase
    {
        private readonly ISellerTrustSafetyService _svc;

        public SellerSafetyController(ISellerTrustSafetyService svc)
        {
            _svc = svc;
        }

        private int GetSellerId()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.Parse(idStr);
        }

        [HttpGet("alerts")]
        public async Task<ActionResult<ApiResponse<List<SellerAlertDto>>>> GetAlerts([FromQuery] bool onlyUnread = false)
        {
            var sellerId = GetSellerId();
            var alerts = await _svc.GetSellerAlertsAsync(sellerId, onlyUnread);

            var data = alerts.Select(a => new SellerAlertDto
            {
                Id = a.Id,
                Severity = a.Severity,
                Type = a.Type,
                Title = a.Title,
                Message = a.Message,
                IsRead = a.IsRead,
                CreatedAt = a.CreatedAt
            }).ToList();

            return Ok(new ApiResponse<List<SellerAlertDto>> { Data = data });
        }

        [HttpGet("cases")]
        public async Task<ActionResult<ApiResponse<List<SellerCaseDto>>>> GetMyCases()
        {
            var sellerId = GetSellerId();
            var cases = await _svc.GetSellerCasesAsync(sellerId);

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

        [HttpPost("alerts/{alertId}/read")]
        public async Task<ActionResult<ApiResponse<object>>> MarkRead([FromRoute] int alertId)
        {
            var sellerId = GetSellerId();
            await _svc.MarkAlertReadAsync(sellerId, alertId);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }

        [HttpPost("evaluate")]
        public async Task<ActionResult<ApiResponse<object>>> EvaluateNow([FromQuery] int windowDays = 30)
        {
            var sellerId = GetSellerId();
            var snapshot = await _svc.EvaluateSellerAsync(sellerId, windowDays);
            return Ok(new ApiResponse<object> { Data = snapshot });
        }

        [HttpPost("cases/{caseId}/initiate-appeal")]
        public async Task<ActionResult<ApiResponse<object>>> InitiateAppeal([FromRoute] int caseId, [FromBody] SellerAppealRequest req)
        {
            var sellerId = GetSellerId();
            await _svc.SellerInitiateAppealAsync(sellerId, caseId, req.AppealText);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }

        [HttpPost("cases/{caseId}/submit-response")]
        public async Task<ActionResult<ApiResponse<object>>> SubmitResponse([FromRoute] int caseId, [FromBody] SellerResponseRequest req)
        {
            var sellerId = GetSellerId();
            await _svc.SellerSubmitInquiryResponseAsync(sellerId, caseId, req.ResponseJson);
            return Ok(new ApiResponse<object> { Data = new { ok = true } });
        }
    }
}