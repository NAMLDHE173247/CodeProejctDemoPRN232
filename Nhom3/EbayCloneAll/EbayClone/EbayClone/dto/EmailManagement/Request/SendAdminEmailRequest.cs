using System.Collections.Generic;

namespace EbayClone.dto.EmailManagement.Request
{
    public class SendAdminEmailRequest
    {
        public List<string>? ToEmails { get; set; }
        public string? TargetRole { get; set; }
        public int? TemplateId { get; set; }
        public string? Subject { get; set; }
        public string? BodyContent { get; set; }
    }
}
