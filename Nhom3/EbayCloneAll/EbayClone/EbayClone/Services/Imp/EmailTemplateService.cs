using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.EmailManagement.Request;
using EbayClone.dto.EmailManagement.Response;
using EbayClone.Model;
using EbayClone.Models;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using EbayClone.Services.Background;

namespace EbayClone.Services.Imp
{
    public class EmailTemplateService : IEmailTemplateService
    {
        private readonly SQLServerDBContext _context;
        private readonly IEmailService _emailService;
        private readonly EmailQueue _emailQueue;

        public EmailTemplateService(SQLServerDBContext context, IEmailService emailService, EmailQueue emailQueue)
        {
            _context = context;
            _emailService = emailService;
            _emailQueue = emailQueue;
        }

        public async Task<List<EmailTemplateDto>> GetAllTemplatesAsync()
        {
            var templates = await _context.EmailTemplates
                .OrderByDescending(t => t.CreatedAt)
                .ToListAsync();

            return templates.Select(t => new EmailTemplateDto
            {
                Id = t.Id,
                Name = t.Name,
                Subject = t.Subject,
                BodyContent = t.BodyContent,
                TemplateCode = t.TemplateCode,
                AvailableVariables = t.AvailableVariables,
                IsActive = t.IsActive,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt
            }).ToList();
        }

        public async Task<EmailTemplateDto> GetTemplateByIdAsync(int id)
        {
            var template = await _context.EmailTemplates.FindAsync(id);
            if (template == null)
            {
                throw new AppException(System.Net.HttpStatusCode.NotFound, 404, "Email template not found.");
            }

            return new EmailTemplateDto
            {
                Id = template.Id,
                Name = template.Name,
                Subject = template.Subject,
                BodyContent = template.BodyContent,
                TemplateCode = template.TemplateCode,
                AvailableVariables = template.AvailableVariables,
                IsActive = template.IsActive,
                CreatedAt = template.CreatedAt,
                UpdatedAt = template.UpdatedAt
            };
        }

        public async Task<EmailTemplateDto> CreateTemplateAsync(CreateEmailTemplateRequest request)
        {
            if (ProductModerationService.HasBannedWords(request.Name, out string wordN))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Tên mẫu có chứa từ cấm: {wordN}");
            }
            if (ProductModerationService.HasBannedWords(request.Subject, out string wordS))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Tiêu đề mẫu có chứa từ cấm: {wordS}");
            }
            if (ProductModerationService.HasBannedWords(request.BodyContent, out string wordB))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Nội dung mẫu có chứa từ cấm: {wordB}");
            }

            var template = new EmailTemplate
            {
                Name = request.Name,
                Subject = request.Subject,
                BodyContent = request.BodyContent,
                TemplateCode = request.TemplateCode,
                AvailableVariables = request.AvailableVariables,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow
            };

            _context.EmailTemplates.Add(template);
            await _context.SaveChangesAsync();

            return new EmailTemplateDto
            {
                Id = template.Id,
                Name = template.Name,
                Subject = template.Subject,
                BodyContent = template.BodyContent,
                TemplateCode = template.TemplateCode,
                AvailableVariables = template.AvailableVariables,
                IsActive = template.IsActive,
                CreatedAt = template.CreatedAt
            };
        }

        public async Task<EmailTemplateDto> UpdateTemplateAsync(int id, UpdateEmailTemplateRequest request)
        {
            var template = await _context.EmailTemplates.FindAsync(id);
            if (template == null)
            {
                throw new AppException(System.Net.HttpStatusCode.NotFound, 404, "Email template not found.");
            }
            if (request.Name != null && ProductModerationService.HasBannedWords(request.Name, out string wordUN))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Tên mẫu có chứa từ cấm: {wordUN}");
            }
            if (request.Subject != null && ProductModerationService.HasBannedWords(request.Subject, out string wordUS))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Tiêu đề mẫu có chứa từ cấm: {wordUS}");
            }
            if (request.BodyContent != null && ProductModerationService.HasBannedWords(request.BodyContent, out string wordUB))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Nội dung mẫu có chứa từ cấm: {wordUB}");
            }

            template.Name = request.Name ?? template.Name;
            template.Subject = request.Subject ?? template.Subject;
            template.BodyContent = request.BodyContent ?? template.BodyContent;
            if (request.TemplateCode != null) template.TemplateCode = request.TemplateCode;
            if (request.AvailableVariables != null) template.AvailableVariables = request.AvailableVariables;
            if (request.IsActive.HasValue) template.IsActive = request.IsActive.Value;
            template.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new EmailTemplateDto
            {
                Id = template.Id,
                Name = template.Name,
                Subject = template.Subject,
                BodyContent = template.BodyContent,
                TemplateCode = template.TemplateCode,
                AvailableVariables = template.AvailableVariables,
                IsActive = template.IsActive,
                CreatedAt = template.CreatedAt,
                UpdatedAt = template.UpdatedAt
            };
        }

        public async Task<bool> DeleteTemplateAsync(int id)
        {
            var template = await _context.EmailTemplates.FindAsync(id);
            if (template == null)
            {
                throw new AppException(System.Net.HttpStatusCode.NotFound, 404, "Email template not found.");
            }

            _context.EmailTemplates.Remove(template);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task SendAdminEmailAsync(SendAdminEmailRequest request)
        {
            // 1. Xác định subject và body gốc
            string subject = request.Subject ?? string.Empty;
            string body = request.BodyContent ?? string.Empty;

            if (request.TemplateId.HasValue)
            {
                var template = await _context.EmailTemplates.FindAsync(request.TemplateId.Value);
                if (template != null)
                {
                    if (string.IsNullOrWhiteSpace(subject)) subject = template.Subject;
                    if (string.IsNullOrWhiteSpace(body)) body = template.BodyContent;
                }
            }

            if (string.IsNullOrWhiteSpace(subject) || string.IsNullOrWhiteSpace(body))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, "Tiêu đề và nội dung email không được để trống.");
            }

            // 2. Validate từ cấm
            if (ProductModerationService.HasBannedWords(subject, out string mailWordS))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Tiêu đề email có chứa từ cấm: {mailWordS}");
            }
            if (ProductModerationService.HasBannedWords(body, out string mailWordB))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, $"Nội dung email có chứa từ cấm: {mailWordB}");
            }

            // 3. Thu thập thông tin người nhận (Email + Đối tượng User đầy đủ)
            var recipients = new List<(string Email, EbayClone.Model.User UserObj)>();

            if (request.ToEmails != null && request.ToEmails.Any())
            {
                var manualEmails = request.ToEmails.Distinct().ToList();
                var foundUsers = await _context.Users
                    .Where(u => manualEmails.Contains(u.Email))
                    .Select(u => new EbayClone.Model.User { Id = u.Id, Email = u.Email, Name = u.Name })
                    .ToListAsync(); // Chỉ lấy Id, Email, Name để tiết kiệm RAM; Worker sẽ lo phần truy vấn sâu
                
                foreach (var email in manualEmails)
                {
                    var user = foundUsers.FirstOrDefault(u => u.Email == email);
                    recipients.Add((email, user));
                }
            }

            if (!string.IsNullOrWhiteSpace(request.TargetRole))
            {
                var roleUsers = await _context.Users
                    .Where(u => u.Role == request.TargetRole && !string.IsNullOrEmpty(u.Email))
                    .Select(u => new EbayClone.Model.User { Id = u.Id, Email = u.Email, Name = u.Name })
                    .ToListAsync(); // Chỉ lấy cơ bản

                foreach (var user in roleUsers)
                {
                    if (!recipients.Any(r => r.Email == user.Email))
                    {
                        recipients.Add((user.Email, user));
                    }
                }
            }

            if (!recipients.Any())
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, "Danh sách người nhận trống.");
            }

            // API không còn làm nhiệm vụ Compile và "nấu" dữ liệu nữa, mọi thứ đã thu gọn thành 1 Danh sách các bản phân công công việc.
            var messagesToSend = new List<CommonModels.BulkEmailJobMessage>();
            foreach (var recipient in recipients)
            {
                messagesToSend.Add(new CommonModels.BulkEmailJobMessage
                {
                    ToEmail = recipient.Email,
                    TargetUserId = recipient.UserObj?.Id,
                    TemplateId = request.TemplateId,
                    CustomSubject = request.TemplateId == null ? subject : null,
                    CustomBody = request.TemplateId == null ? body : null
                });
            }

            // Gửi toàn bộ danh sách khối lượng nhẹ vào RabbitMQ
            await _emailQueue.QueueBulkEmailAsync(messagesToSend);
        }
    }
}
