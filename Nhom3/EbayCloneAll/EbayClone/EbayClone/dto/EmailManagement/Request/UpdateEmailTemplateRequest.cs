using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.EmailManagement.Request
{
    public class UpdateEmailTemplateRequest
    {
        [StringLength(255)]
        public string Name { get; set; }

        [StringLength(255)]
        public string Subject { get; set; }

        public string BodyContent { get; set; }

        [StringLength(50)]
        public string TemplateCode { get; set; }

        public string? AvailableVariables { get; set; }

        public bool? IsActive { get; set; }
    }
}
