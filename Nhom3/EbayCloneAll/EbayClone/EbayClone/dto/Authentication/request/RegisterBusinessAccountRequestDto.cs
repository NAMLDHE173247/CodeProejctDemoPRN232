using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.Authentication.request
{
    public class RegisterBusinessAccountRequestDto
    {
        [Required]
        [MaxLength(100)]
        public string BusinessName { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        [MaxLength(200)]
        public string BusinessEmail { get; set; } = string.Empty;

        [Required]
        [MinLength(6)]
        [MaxLength(100)]
        public string Password { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? Country { get; set; }
    }
}
