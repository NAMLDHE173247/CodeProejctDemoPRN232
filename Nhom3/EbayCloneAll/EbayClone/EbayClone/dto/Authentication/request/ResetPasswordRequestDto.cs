namespace EbayClone.dto.Authentication.request
{
    public class ResetPasswordRequestDto
    {
        public string ResetToken { get; set; }
        public string NewPassword { get; set; }
    }
}
