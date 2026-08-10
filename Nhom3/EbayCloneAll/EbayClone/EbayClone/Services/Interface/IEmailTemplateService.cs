using EbayClone.dto.EmailManagement.Request;
using EbayClone.dto.EmailManagement.Response;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace EbayClone.Services.Interface
{
    public interface IEmailTemplateService
    {
        Task<List<EmailTemplateDto>> GetAllTemplatesAsync();
        Task<EmailTemplateDto> GetTemplateByIdAsync(int id);
        Task<EmailTemplateDto> CreateTemplateAsync(CreateEmailTemplateRequest request);
        Task<EmailTemplateDto> UpdateTemplateAsync(int id, UpdateEmailTemplateRequest request);
        Task<bool> DeleteTemplateAsync(int id);
        Task SendAdminEmailAsync(SendAdminEmailRequest request);
    }
}
