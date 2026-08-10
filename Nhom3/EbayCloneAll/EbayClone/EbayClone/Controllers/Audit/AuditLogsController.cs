using EbayClone.Constants;
using EbayClone.Services.Inf;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers
{
    [Route("api/audit-logs")]
    [ApiController]
    [Authorize(Roles = AppRoles.SuperAdminOrCompliance)]
    public class AuditLogsController : ControllerBase
    {
        private readonly IAuditSensitiveLogService _auditSensitiveLogService;

        public AuditLogsController(IAuditSensitiveLogService auditSensitiveLogService)
        {
            _auditSensitiveLogService = auditSensitiveLogService;
        }

        [HttpGet("{auditLogId:guid}/sensitive-raw")]
        //[Authorize(Roles = "Admin,Fraud,Compliance")]
        public async Task<IActionResult> GetSensitiveRaw(Guid auditLogId)
        {
            var data = await _auditSensitiveLogService.GetRawByAuditLogIdAsync(auditLogId);

            if (data == null || data.Count == 0)
                return NotFound(new
                {
                    message = "Không tìm thấy dữ liệu sensitive cho audit log này."
                });

            return Ok(new
            {
                auditLogId,
                count = data.Count,
                items = data
            });
        }
    }
}