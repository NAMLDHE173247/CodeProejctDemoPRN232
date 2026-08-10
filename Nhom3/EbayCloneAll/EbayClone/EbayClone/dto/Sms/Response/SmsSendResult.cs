namespace EbayClone.dto.Sms.Response
{
    /// <summary>
    /// Normalized response returned by the SMS service.
    /// </summary>
    public class SmsSendResult
    {
        public bool Success { get; set; }

        public string MessageSid { get; set; } = string.Empty;

        public string ProviderStatus { get; set; } = string.Empty;

        public string ToPhoneNumber { get; set; } = string.Empty;

        public string Message { get; set; } = string.Empty;
    }
}
