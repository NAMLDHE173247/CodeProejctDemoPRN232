using EbayClone.dto.Authentication.request;

namespace EbayClone.Services.Interface
{
    public interface IAuthenticationService
    {
        public bool isCorrectAccount(string username, string password);
        public bool isCorrectAccount(AccountRequestDto account);
    }
}
