using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.Authentication.request
{
    public class VerifyOtpRequestDto
    {
        [Required]
        public string Email { get; set; } = string.Empty;

        [Required]
        public string Otp { get; set; } = string.Empty;
    }
}
