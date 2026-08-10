using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.Sms.Request
{
    public class SendSmsRequest
    {
        [Required]
        [RegularExpression(@"^\+[1-9]\d{1,14}$", ErrorMessage = "Phone number must follow E.164 format, for example: +14155552671.")]
        public string ToPhoneNumber { get; set; } = string.Empty;

        [Required]
        [StringLength(1600, MinimumLength = 1)]
        public string Message { get; set; } = string.Empty;
    }
}
