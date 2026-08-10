using EbayClone.Constants;
using EbayClone.dto;
using EbayClone.dto.common;
using EbayClone.dto.feedback;
using EbayClone.dto.Feedback.request;
using EbayClone.dto.Feedback.response;
using EbayClone.Services;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;

namespace EbayClone.Controllers
{
    [ApiController]
    [Route("api/feedback")]
    public class FeedbackController : ControllerBase
    {
        private readonly IFeedbackService _service;

        public FeedbackController(IFeedbackService service)
        {
            _service = service;
        }
        [HttpPost("platform")]
        public async Task<ActionResult<ApiResponse<FeedbackResponse>>> Create(
            [FromBody] CreateFeedbackRequest req)
        {
            var userAgent = Request.Headers["User-Agent"].ToString();
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();

            var result = await _service.CreateAsync(req, userAgent, ip);

            return Ok(new ApiResponse<FeedbackResponse>
            {
                Status = "success",
                Code = 200,
                Data = result
            });
        }

        [HttpGet("platform")]
        public async Task<ActionResult<ApiResponse<PagedResult<FeedbackResponse>>>> GetList(
            [FromQuery] FeedbackQuery query)
        {
            var result = await _service.GetListAsync(query);

            return Ok(new ApiResponse<PagedResult<FeedbackResponse>>
            {
                Status = "success",
                Code = 200,
                Data = result
            });
        }
        [Authorize(Roles = AppRoles.SuperAdminOrSupport)]
        [HttpGet("platform/stats")]
        public async Task<ActionResult<ApiResponse<FeedbackStatsResponse>>> GetStats()
        {
            var stats = await _service.GetStatsAsync();

            return Ok(new ApiResponse<FeedbackStatsResponse>
            {
                Status = "success",
                Code = 200,
                Data = stats
            });
        }
    }
}
