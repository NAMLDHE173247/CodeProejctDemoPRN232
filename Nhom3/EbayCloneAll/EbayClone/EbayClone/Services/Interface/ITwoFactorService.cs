using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface ITwoFactorService
    {
        string GenerateSecretKey();
        string GetAuthenticatorUri(string email, string secretKey, string issuer = "EbayCloneAdmin");
        bool ValidateCode(string secretKey, string code);
    }
}
