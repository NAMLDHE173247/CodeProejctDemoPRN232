using System;

namespace EbayClone.dto.EmailManagement.Response
{
    public class EmailTemplateDto
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Subject { get; set; }
        public string BodyContent { get; set; }
        public string TemplateCode { get; set; }
        public string? AvailableVariables { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
