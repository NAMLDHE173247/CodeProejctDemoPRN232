namespace EbayClone.dto.Authentication.request
{
    public class AccountRequestDto
    {
        public string? Username { get; set; }
        public string? Email { get; set; }
        public string Password { get; set; }
        public string? TwoFactorCode { get; set; }
    }


}
