using EbayClone.Services.Inf;
using Microsoft.AspNetCore.DataProtection;

namespace EbayClone.Services
{
    public class AuditDataProtectionService : IAuditDataProtectionService
    {
        private readonly IDataProtector _protector;

        public AuditDataProtectionService(IDataProtectionProvider provider)
        {
            _protector = provider.CreateProtector("EbayClone.AuditLog.Sensitive.v1");
        }

        public string Protect(string plainText)
        {
            if (string.IsNullOrEmpty(plainText))
                return plainText;

            return _protector.Protect(plainText);
        }

        public string Unprotect(string protectedText)
        {
            if (string.IsNullOrEmpty(protectedText))
                return protectedText;

            return _protector.Unprotect(protectedText);
        }
    }
}