using EbayClone.dto.Sms.Response;

namespace EbayClone.Services.Interface
{
    /// <summary>
    /// Abstraction for sending SMS messages through an external provider.
    /// </summary>
    public interface ISmsSender
    {
        Task<SmsSendResult> SendAsync(
            string toPhoneNumber,
            string message,
            CancellationToken cancellationToken = default);

        Task<SmsSendResult> SendOtpAsync(
            string toPhoneNumber,
            CancellationToken cancellationToken = default);
    }
}
