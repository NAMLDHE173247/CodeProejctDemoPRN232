using EbayClone.Constants;
using EbayClone.dto;
using EbayClone.dto.Report;
using EbayClone.Filters;
using EbayClone.Services.Imp;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.Report
{
    [Route("api/reports")]
    [ApiController]
    public class ReportController : ControllerBase
    {
        private readonly IReportService _reportService;

        public ReportController(IReportService reportService)
        {
            _reportService = reportService;
        }

        [AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var reports = await _reportService.GetAllReportsAsync();
            return Ok(new ApiResponse<List<ReportResponse>> { Code = 200, Status = "SUCCESS", Data = reports });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetDetail(int id)
        {
            var report = await _reportService.GetReportDetailAsync(id);

            if (report == null)
                return NotFound(new ApiResponse<object> { Code = 404, Status = "Report not found" });

            return Ok(new ApiResponse<ReportDetailResponse> { Code = 200, Status = "SUCCESS", Data = report });
        }

        [HttpPost("{id}/approve")]
        public async Task<IActionResult> Approve(int id)
        {
            var result = await _reportService.ApproveReportAsync(id, null);

            if (!result)
                return BadRequest(new ApiResponse<object> { Code = 400, Status = "Failed to approve report" });

            return Ok(new ApiResponse<object> { Code = 200, Status = "SUCCESS", Data = new { Success = true, Message = "Report approved" } });
        }

        [HttpPost("{id}/reject")]
        public async Task<IActionResult> Reject(int id)
        {
            var result = await _reportService.RejectReportAsync(id, null);

            if (!result)
                return BadRequest(new ApiResponse<object> { Code = 400, Status = "Failed to reject report" });

            return Ok(new ApiResponse<object> { Code = 200, Status = "SUCCESS", Data = new { Success = true, Message = "Report rejected" } });
        }

        [HttpPost]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> Create([FromForm] CreateReportRequest request)
        {
            var userId = int.Parse(User.FindFirst("id").Value);

            var result = await _reportService.CreateReportAsync(request, userId);

            if (!result)
                return BadRequest(new { status = "Failed to create report" });

            return Ok(new { status = "Report created successfully" });
        }
    }
}
