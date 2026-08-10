using EbayClone.dto.Authentication.request;
using EbayClone.dto.Authentication.response;

namespace EbayClone.Services.Interface
{
    public interface IPersonalRegistrationService
    {
        Task<PendingPersonalRegistrationResponseDto> BeginRegistrationAsync(RegisterPersonalAccountRequestDto request);
        Task<RegisterAccountResponseDto> VerifyOtpAsync(VerifyOtpRequestDto request);
        Task<PendingPersonalRegistrationResponseDto> BeginBusinessRegistrationAsync(RegisterBusinessAccountRequestDto request);
        Task<RegisterAccountResponseDto> VerifyBusinessOtpAsync(VerifyOtpRequestDto request);
    }
}
