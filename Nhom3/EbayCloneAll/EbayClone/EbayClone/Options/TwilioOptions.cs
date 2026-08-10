using System.ComponentModel.DataAnnotations;

namespace EbayClone.Options
{
    /// <summary>
    /// Strongly typed configuration for Twilio SMS settings.
    /// </summary>
    public class TwilioOptions
    {
        public const string SectionName = "Twilio";

        [Required]
        public string AccountSid { get; set; } = string.Empty;

        [Required]
        public string AuthToken { get; set; } = string.Empty;

        [Required]
        [RegularExpression(@"^\+[1-9]\d{1,14}$", ErrorMessage = "FromPhoneNumber must be in E.164 format.")]
        public string FromPhoneNumber { get; set; } = string.Empty;
    }
}
