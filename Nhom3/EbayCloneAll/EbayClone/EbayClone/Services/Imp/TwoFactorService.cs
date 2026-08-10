using EbayClone.Services.Interface;
using OtpNet;

namespace EbayClone.Services.Imp
{
    public class TwoFactorService : ITwoFactorService
    {
        public string GenerateSecretKey()
        {
            var key = KeyGeneration.GenerateRandomKey(20);
            return Base32Encoding.ToString(key);
        }

        public string GetAuthenticatorUri(string email, string secretKey, string issuer = "EbayCloneAdmin")
        {
            return $"otpauth://totp/{Uri.EscapeDataString(issuer)}:{Uri.EscapeDataString(email)}?secret={secretKey}&issuer={Uri.EscapeDataString(issuer)}&digits=6";
        }

        public bool ValidateCode(string secretKey, string code)
        {
            if (string.IsNullOrEmpty(secretKey) || string.IsNullOrEmpty(code))
                return false;

            var secretBytes = Base32Encoding.ToBytes(secretKey);
            var totp = new Totp(secretBytes);
            
            return totp.VerifyTotp(code, out long timeWindowUsed, new VerificationWindow(2, 2));
        }
    }
}
