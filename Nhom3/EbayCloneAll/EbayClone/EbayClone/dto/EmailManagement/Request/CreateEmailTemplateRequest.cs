using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.EmailManagement.Request
{
    public class CreateEmailTemplateRequest
    {
        [Required]
        [StringLength(255)]
        public string Name { get; set; }

        [Required]
        [StringLength(255)]
        public string Subject { get; set; }

        [Required]
        public string BodyContent { get; set; }

        [Required]
        [StringLength(50)]
        public string TemplateCode { get; set; }

        public string? AvailableVariables { get; set; }

        public bool IsActive { get; set; } = true;
    }
}
