using EbayClone.dto.Authentication.request;
using EbayClone.Model;
using System.Security.Claims;

namespace EbayClone.Services.Interface
{
    public interface IJwtSerivice
    {
        public string GenerateAccessToken(User user);
        public Task<string> GenerateFressToken(User user);
        public bool IsValidAccessToken(string accessToken, out ClaimsPrincipal claimsPrincipal);
        //public Task<bool> IsValidFressToken(RefreshTokenRequestDto refreshTokenRequestDto);
        public Task<User> GetUserFromRefreshTokenAsync(RefreshTokenRequestDto refreshTokenRequestDto);
        public Task InvokeRefreshToken(int userId);

        string GenerateResetPasswordToken(User user);
        bool ValidateResetPasswordToken(string token, out int userId);

        // OTP methods
        Task<string> StoreOtpAsync(string email);
        bool VerifyOtpAndGetResetToken(string email, string otp, int userId, out string resetToken);

    }
}
