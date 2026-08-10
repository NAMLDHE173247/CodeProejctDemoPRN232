using CommonModels;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace EbayClone.Services.Interface
{
    public class MailMessageDto
    {
        public string To { get; set; }
        public string Subject { get; set; }
        public string Body { get; set; }
    }

    public interface IEmailService
    {
        /// <summary>
        /// Gửi email cho một địa chỉ đích.
        /// </summary>
        Task SendAsync(string toEmail, string subject, string body);

        /// <summary>
        /// Gửi cùng một email cho nhiều địa chỉ cùng lúc (BCC).
        /// </summary>
        Task SendBulkAsync(List<string> toEmails, string subject, string body);
        /// <sumary>
        /// Gửi email dùng rabbitMQ
        /// </sumary>
        Task PublishEmail(SendEmailRequest request);

        /// <summary>
        /// Gửi danh sách các email khác nhau (cá nhân hóa) một cách tối ưu.
        /// </summary>
        Task SendBulkPersonalizedAsync(List<MailMessageDto> messages);
    }
}
