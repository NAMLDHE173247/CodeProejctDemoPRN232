namespace EbayClone.dto.Authentication.request
{
    public class RefreshTokenRequestDto
    {
        public string RefreshToken { get; set; }
        public string DeviceId { get; set; }
    }
}
