using System.Collections.Generic;
using System.Threading.Tasks;
using EbayClone.Services.Interface;
using EbayClone.Services.Background;

namespace EbayClone.Services.Imp
{
    public class SystemEmailService : ISystemEmailService
    {
        private readonly ITemplateService _templateService;
        private readonly EmailQueue _emailQueue;

        public SystemEmailService(ITemplateService templateService, EmailQueue emailQueue)
        {
            _templateService = templateService;
            _emailQueue = emailQueue;
        }

        public async Task SendEmailAsync(string templateCode, string toEmail, object payload)
        {
            // Worker sẽ làm nhiệm vụ biên dịch Handlebars, chúng ta chỉ đẩy JSON Payload qua hàng đợi
            string payloadJson = System.Text.Json.JsonSerializer.Serialize(payload);

            var message = new CommonModels.BulkEmailJobMessage
            {
                ToEmail = toEmail,
                TemplateCode = templateCode,
                PayloadJson = payloadJson
            };

            await _emailQueue.QueueEmailAsync(message);
        }

        public async Task SendBulkEmailAsync(string templateCode, List<string> toEmails, object payload)
        {
            // Worker sẽ đảm nhiệm biên dịch dựa trên Object được Serialize
            string payloadJson = System.Text.Json.JsonSerializer.Serialize(payload);

            var messages = new List<CommonModels.BulkEmailJobMessage>();
            foreach (var email in toEmails)
            {
                messages.Add(new CommonModels.BulkEmailJobMessage
                {
                    ToEmail = email,
                    TemplateCode = templateCode,
                    PayloadJson = payloadJson
                });
            }

            // 2. Đẩy toàn bộ vào hàng đợi xử lý ngầm (Worker lo phần còn lại)
            await _emailQueue.QueueBulkEmailAsync(messages);
        }
    }
}
