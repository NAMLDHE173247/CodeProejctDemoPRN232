namespace EbayClone.dto.Authentication.response
{
    public class PendingPersonalRegistrationResponseDto
    {
        public string Email { get; set; } = string.Empty;
        public int ExpiresInMinutes { get; set; }
        public bool RequiresOtpVerification { get; set; }
    }
}
