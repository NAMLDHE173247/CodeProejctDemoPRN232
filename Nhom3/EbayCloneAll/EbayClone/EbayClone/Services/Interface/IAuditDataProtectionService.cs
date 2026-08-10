namespace EbayClone.Services.Inf
{
    public interface IAuditDataProtectionService
    {
        string Protect(string plainText);
        string Unprotect(string protectedText);
    }
}