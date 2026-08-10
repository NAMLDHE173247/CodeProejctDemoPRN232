using EbayClone.Constants;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.Audit
{
    [Authorize(Roles = AppRoles.SuperAdminOrCompliance)]
    public class AuditController : Controller
    {
        private readonly IRevertService _revertService;

        public AuditController(IRevertService revertService)
        {
            _revertService = revertService;
        }
        public IActionResult Index()
        {
            return View();
        }

        [HttpPost("revert/{auditId}")]
        public async Task<IActionResult> Revert(Guid auditId)
        {
            await _revertService.Revert(auditId);

            return Ok("Reverted");
        }
    }
}
