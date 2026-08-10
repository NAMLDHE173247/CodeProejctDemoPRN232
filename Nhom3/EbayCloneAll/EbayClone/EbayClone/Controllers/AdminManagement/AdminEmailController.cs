using EbayClone.Constants;
using EbayClone.dto.EmailManagement.Request;
using EbayClone.dto.EmailManagement.Response;
using EbayClone.Services;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;

namespace EbayClone.Controllers.AdminManagement
{
    [ApiController]
    [Route("api/admin/email-templates")]
    [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
    public class AdminEmailController : ControllerBase
    {
        private readonly IEmailTemplateService _emailTemplateService;

        public AdminEmailController(IEmailTemplateService emailTemplateService)
        {
            _emailTemplateService = emailTemplateService;
        }

        [HttpGet("banned-words")]
        public IActionResult GetBannedWords()
        {
            return Ok(new { success = true, data = ProductModerationService.BannedWords });
        }

        [HttpGet("db-models")]
        public IActionResult GetDatabaseModels()
        {
            try
            {
                // Sử dụng Reflection để trích xuất tự động toàn bộ cấu trúc DB Models
                var assembly = typeof(EbayClone.Model.User).Assembly;

                var models = System.Linq.Enumerable.ToList(
                    System.Linq.Enumerable.Select(
                        System.Linq.Enumerable.Where(assembly.GetTypes(), t => t.IsClass && t.IsPublic && t.Namespace == "EbayClone.Model"),
                        t => new {
                            name = t.Name,
                            fields = System.Linq.Enumerable.ToList(
                                System.Linq.Enumerable.Select(
                                    t.GetProperties(System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance),
                                    p => p.Name
                                )
                            )
                        }
                    )
                );

                // Thêm biến hệ thống cố định
                models.Add(new { name = "SystemInfo", fields = new System.Collections.Generic.List<string> { "AppName", "CurrentTime" } });

                return Ok(new { success = true, data = models });
            }
            catch (System.Exception ex)
            {
                return BadRequest(new { success = false, message = "Lỗi Reflection Database Models: " + ex.Message });
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetAllTemplates()
        {
            var result = await _emailTemplateService.GetAllTemplatesAsync();
            return Ok(new { success = true, data = result });
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetTemplateById(int id)
        {
            var result = await _emailTemplateService.GetTemplateByIdAsync(id);
            return Ok(new { success = true, data = result });
        }

        [HttpPost]
        public async Task<IActionResult> CreateTemplate([FromBody] CreateEmailTemplateRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _emailTemplateService.CreateTemplateAsync(request);
            return Ok(new { success = true, data = result, message = "Email template created successfully" });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateTemplate(int id, [FromBody] UpdateEmailTemplateRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var result = await _emailTemplateService.UpdateTemplateAsync(id, request);
            return Ok(new { success = true, data = result, message = "Email template updated successfully" });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTemplate(int id)
        {
            await _emailTemplateService.DeleteTemplateAsync(id);
            return Ok(new { success = true, message = "Email template deleted successfully" });
        }

        [HttpPost("/api/admin/email/send")]
        public async Task<IActionResult> SendAdminEmail([FromBody] SendAdminEmailRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            await _emailTemplateService.SendAdminEmailAsync(request);
            return Ok(new { success = true, message = $"Email successfully sent to {request.ToEmails.Count} recipients." });
        }
    }
}
