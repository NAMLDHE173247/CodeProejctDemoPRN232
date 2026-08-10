using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using EbayClone.Constants;
using EbayClone.Services.Interface;
using EbayClone.dto;
using EbayClone.dto.AccountApproval.Request;
using EbayClone.dto.AccountApproval.Response;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.AdminManagement
{
    [ApiController]
    [Route("api/admin/accounts")]
    [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
    public class AccountApprovalController : ControllerBase
    {
        private readonly IAccountApprovalService _service;

        public AccountApprovalController(IAccountApprovalService service)
        {
            _service = service;
        }

        [HttpPost("/api/register-with-approval")]
        [AllowAnonymous]
        public async Task<IActionResult> Register([FromBody] RegisterWithApprovalRequest request)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            var result = await _service.ValidateAndRegisterAsync(request);
            return Ok(new { success = true, data = result });
        }

        [HttpGet]
        public async Task<IActionResult> GetAccounts([FromQuery] int? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var result = await _service.GetAccountsByStatusAsync(status, page, pageSize);
            return Ok(new { success = true, data = result });
        }

        [HttpPost("approve-bulk")]
        public async Task<IActionResult> ApproveBulk([FromBody] BulkApprovalRequest request)
        {
            int adminId = GetUserId();
            await _service.BulkApproveAsync(request, adminId);
            return Ok(new { success = true, message = "Accounts approved successfully." });
        }

        [HttpPost("reject-bulk")]
        public async Task<IActionResult> RejectBulk([FromBody] BulkApprovalRequest request)
        {
            int adminId = GetUserId();
            await _service.BulkRejectAsync(request, adminId);
            return Ok(new { success = true, message = "Accounts rejected successfully." });
        }

        [HttpPut("{id}/unreject")]
        public async Task<IActionResult> Unreject(int id)
        {
            int adminId = GetUserId();
            await _service.UnrejectAccountAsync(id, adminId);
            return Ok(new { success = true, message = "Account unrejected." });
        }

        [HttpPut("{id}/need-more-info")]
        public async Task<IActionResult> NeedMoreInfo(int id)
        {
            int adminId = GetUserId();
            await _service.MarkNeedMoreInfoAsync(id, adminId);
            return Ok(new { success = true, message = "Account marked for more info." });
        }

        private int GetUserId()
        {
            var idClaim = User.FindFirst("userId") ?? User.FindFirst(ClaimTypes.NameIdentifier);
            return idClaim != null ? int.Parse(idClaim.Value) : 0;
        }
    }
}
