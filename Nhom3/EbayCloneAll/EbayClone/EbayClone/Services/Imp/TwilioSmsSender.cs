using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using EbayClone.dto.Sms.Response;
using EbayClone.Options;
using EbayClone.Services.Interface;
using Microsoft.Extensions.Options;

namespace EbayClone.Services.Imp
{
    public class TwilioSmsSender : ISmsSender
    {
        private static readonly Regex E164Regex = new(@"^\+[1-9]\d{1,14}$", RegexOptions.Compiled);
        private readonly HttpClient _httpClient;
        private readonly TwilioOptions _options;
        private readonly ILogger<TwilioSmsSender> _logger;

        public TwilioSmsSender(
            HttpClient httpClient,
            IOptions<TwilioOptions> options,
            ILogger<TwilioSmsSender> logger)
        {
            _httpClient = httpClient;
            _options = options.Value;
            _logger = logger;
        }

        public async Task<SmsSendResult> SendAsync(
            string toPhoneNumber,
            string message,
            CancellationToken cancellationToken = default)
        {
            ValidatePhoneNumber(toPhoneNumber);

            if (string.IsNullOrWhiteSpace(message))
            {
                throw new ArgumentException("SMS message cannot be empty.", nameof(message));
            }

            // LỖI CHÍNH ĐÃ SỬA: URL phải đầy đủ và chứa AccountSid
            var twilioUrl = $"https://api.twilio.com/2010-04-01/Accounts/{_options.AccountSid}/Messages.json";

            var formValues = new Dictionary<string, string>
            {
                ["To"] = toPhoneNumber,
                ["From"] = _options.FromPhoneNumber, // Phải là +13186107990
                ["Body"] = message.Trim()
            };

            using var request = new HttpRequestMessage(HttpMethod.Post, twilioUrl)
            {
                Content = new FormUrlEncodedContent(formValues)
            };

            // Xác thực Basic Auth (Sid:Token)
            request.Headers.Authorization = BuildBasicAuthHeader(_options.AccountSid, _options.AuthToken);

            try
            {
                using var response = await _httpClient.SendAsync(request, cancellationToken);
                var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogError(
                        "Twilio SMS send failed. StatusCode: {StatusCode}, To: {ToPhoneNumber}, Response: {ResponseBody}",
                        (int)response.StatusCode,
                        toPhoneNumber,
                        responseBody);

                    // Trả về kết quả thất bại thay vì throw lỗi để tránh 502 ở Gateway
                    return new SmsSendResult { Success = false, Message = $"Twilio Error: {response.StatusCode}" };
                }

                var twilioResponse = JsonSerializer.Deserialize<TwilioMessageResponse>(
                    responseBody,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

                return new SmsSendResult
                {
                    Success = true,
                    MessageSid = twilioResponse?.Sid,
                    ProviderStatus = twilioResponse?.Status ?? "queued",
                    ToPhoneNumber = toPhoneNumber,
                    Message = "SMS sent successfully."
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error while sending SMS to {ToPhoneNumber}", toPhoneNumber);
                return new SmsSendResult { Success = false, Message = ex.Message };
            }
        }

        public Task<SmsSendResult> SendOtpAsync(
            string toPhoneNumber,
            CancellationToken cancellationToken = default)
        {
            // Tạo mã OTP 6 số ngẫu nhiên
            var otpCode = RandomNumberGenerator.GetInt32(100000, 999999).ToString();
            var message = $"EbayClone verification code: {otpCode}. Expires in 5 mins.";

            return SendAsync(toPhoneNumber, message, cancellationToken);
        }

        private static void ValidatePhoneNumber(string toPhoneNumber)
        {
            if (string.IsNullOrWhiteSpace(toPhoneNumber) || !E164Regex.IsMatch(toPhoneNumber))
            {
                throw new ArgumentException("Phone number must be E.164 (+84...)");
            }
        }

        private static AuthenticationHeaderValue BuildBasicAuthHeader(string accountSid, string authToken)
        {
            var rawCredentials = $"{accountSid}:{authToken}";
            var encodedCredentials = Convert.ToBase64String(Encoding.UTF8.GetBytes(rawCredentials));
            return new AuthenticationHeaderValue("Basic", encodedCredentials);
        }

        private sealed class TwilioMessageResponse
        {
            public string? Sid { get; set; }
            public string? Status { get; set; }
        }
    }
}