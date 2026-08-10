using System;

namespace CommonModels
{
    public class BulkEmailJobMessage
    {
        public string ToEmail { get; set; } = string.Empty;

        // Context IDs: Worker sẽ tự Query Eager Loading từ DB nếu có các ID này
        public int? TargetUserId { get; set; }

        // Template References
        public int? TemplateId { get; set; }
        public string? TemplateCode { get; set; }

        // Plain Text / Custom Inline Handlebars (Dành cho Admin gửi Custom)
        public string? CustomSubject { get; set; }
        public string? CustomBody { get; set; }

        // JSON Payload: Dành cho System Email có biến nội suy tạm thời không có trong DB (VD: OTP)
        public string? PayloadJson { get; set; }
    }
}
