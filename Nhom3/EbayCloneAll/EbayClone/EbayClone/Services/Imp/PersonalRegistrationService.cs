using System.Net;
using System.Security.Cryptography;
using System.Text.Json;
using EbayClone.CustomException;
using EbayClone.dto.Authentication.request;
using EbayClone.dto.Authentication.response;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using StackExchange.Redis;

namespace EbayClone.Services.Imp
{
    public class PersonalRegistrationService : IPersonalRegistrationService
    {
        private const int OtpExpiryMinutes = 5;
        private const string PersonalCacheKeyPrefix = "personal_registration:";
        private const string BusinessCacheKeyPrefix = "business_registration:";

        private readonly IDatabase _redis;
        private readonly IEmailService _emailService;
        private readonly IUserService _userService;
        private readonly SQLServerDBContext _dbContext;

        public PersonalRegistrationService(
            IConnectionMultiplexer redisConnection,
            IEmailService emailService,
            IUserService userService,
            SQLServerDBContext dbContext)
        {
            _redis = redisConnection.GetDatabase();
            _emailService = emailService;
            _userService = userService;
            _dbContext = dbContext;
        }

        public async Task<PendingPersonalRegistrationResponseDto> BeginRegistrationAsync(RegisterPersonalAccountRequestDto request)
        {
            var normalizedEmail = NormalizeEmail(request.Email);
            await EnsureEmailIsAvailableAsync(normalizedEmail);

            var pendingRegistration = new PendingPersonalRegistrationCacheItem
            {
                FirstName = request.FirstName.Trim(),
                LastName = request.LastName.Trim(),
                Email = normalizedEmail,
                Password = request.Password,
                PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim(),
                Otp = GenerateOtp(),
                CreatedAtUtc = DateTime.UtcNow
            };

            var cacheKey = GetPersonalCacheKey(normalizedEmail);
            var payload = JsonSerializer.Serialize(pendingRegistration);
            await _redis.StringSetAsync(cacheKey, payload, TimeSpan.FromMinutes(OtpExpiryMinutes));

            try
            {
                await _emailService.SendAsync(
                    normalizedEmail,
                    "[EbayClone] Verify your personal account",
                    BuildOtpEmailBody(
                        pendingRegistration.FirstName,
                        pendingRegistration.Otp,
                        "personal account registration"));
            }
            catch
            {
                await _redis.KeyDeleteAsync(cacheKey);
                throw;
            }

            return new PendingPersonalRegistrationResponseDto
            {
                Email = normalizedEmail,
                ExpiresInMinutes = OtpExpiryMinutes,
                RequiresOtpVerification = true
            };
        }

        public async Task<PendingPersonalRegistrationResponseDto> BeginBusinessRegistrationAsync(RegisterBusinessAccountRequestDto request)
        {
            var normalizedEmail = NormalizeEmail(request.BusinessEmail);
            await EnsureEmailIsAvailableAsync(normalizedEmail);

            var pendingRegistration = new PendingBusinessRegistrationCacheItem
            {
                BusinessName = request.BusinessName.Trim(),
                BusinessEmail = normalizedEmail,
                Password = request.Password,
                Country = string.IsNullOrWhiteSpace(request.Country) ? null : request.Country.Trim(),
                Otp = GenerateOtp(),
                CreatedAtUtc = DateTime.UtcNow
            };

            var cacheKey = GetBusinessCacheKey(normalizedEmail);
            var payload = JsonSerializer.Serialize(pendingRegistration);
            await _redis.StringSetAsync(cacheKey, payload, TimeSpan.FromMinutes(OtpExpiryMinutes));

            try
            {
                await _emailService.SendAsync(
                    normalizedEmail,
                    "[EbayClone] Verify your business account",
                    BuildOtpEmailBody(
                        pendingRegistration.BusinessName,
                        pendingRegistration.Otp,
                        "business account registration"));
            }
            catch
            {
                await _redis.KeyDeleteAsync(cacheKey);
                throw;
            }

            return new PendingPersonalRegistrationResponseDto
            {
                Email = normalizedEmail,
                ExpiresInMinutes = OtpExpiryMinutes,
                RequiresOtpVerification = true
            };
        }

        public async Task<RegisterAccountResponseDto> VerifyOtpAsync(VerifyOtpRequestDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Otp))
            {
                throw new AppException(HttpStatusCode.BadRequest, 400, "Email and OTP are required.");
            }

            var normalizedEmail = NormalizeEmail(request.Email);
            var cacheKey = GetPersonalCacheKey(normalizedEmail);
            var cachedValue = await _redis.StringGetAsync(cacheKey);

            if (cachedValue.IsNullOrEmpty)
            {
                throw new AppException(HttpStatusCode.BadRequest, 400, "OTP is invalid or has expired.");
            }

            var pendingRegistration = JsonSerializer.Deserialize<PendingPersonalRegistrationCacheItem>(cachedValue!);
            if (pendingRegistration == null)
            {
                await _redis.KeyDeleteAsync(cacheKey);
                throw new AppException(HttpStatusCode.BadRequest, 400, "Pending registration data is invalid.");
            }

            if (!string.Equals(pendingRegistration.Otp, request.Otp.Trim(), StringComparison.Ordinal))
            {
                throw new AppException(HttpStatusCode.BadRequest, 400, "OTP is invalid or has expired.");
            }

            var registerRequest = new RegisterPersonalAccountRequestDto
            {
                FirstName = pendingRegistration.FirstName,
                LastName = pendingRegistration.LastName,
                Email = pendingRegistration.Email,
                Password = pendingRegistration.Password,
                PhoneNumber = pendingRegistration.PhoneNumber
            };

            var result = await _userService.RegisterPersonalAccountAsync(registerRequest);
            await _redis.KeyDeleteAsync(cacheKey);

            return result;
        }

        public async Task<RegisterAccountResponseDto> VerifyBusinessOtpAsync(VerifyOtpRequestDto request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Otp))
            {
                throw new AppException(HttpStatusCode.BadRequest, 400, "Email and OTP are required.");
            }

            var normalizedEmail = NormalizeEmail(request.Email);
            var cacheKey = GetBusinessCacheKey(normalizedEmail);
            var cachedValue = await _redis.StringGetAsync(cacheKey);

            if (cachedValue.IsNullOrEmpty)
            {
                throw new AppException(HttpStatusCode.BadRequest, 400, "OTP is invalid or has expired.");
            }

            var pendingRegistration = JsonSerializer.Deserialize<PendingBusinessRegistrationCacheItem>(cachedValue!);
            if (pendingRegistration == null)
            {
                await _redis.KeyDeleteAsync(cacheKey);
                throw new AppException(HttpStatusCode.BadRequest, 400, "Pending registration data is invalid.");
            }

            if (!string.Equals(pendingRegistration.Otp, request.Otp.Trim(), StringComparison.Ordinal))
            {
                throw new AppException(HttpStatusCode.BadRequest, 400, "OTP is invalid or has expired.");
            }

            var registerRequest = new RegisterBusinessAccountRequestDto
            {
                BusinessName = pendingRegistration.BusinessName,
                BusinessEmail = pendingRegistration.BusinessEmail,
                Password = pendingRegistration.Password,
                Country = pendingRegistration.Country
            };

            var result = await _userService.RegisterBusinessAccountAsync(registerRequest);
            await _redis.KeyDeleteAsync(cacheKey);

            return result;
        }

        private async Task EnsureEmailIsAvailableAsync(string email)
        {
            var exists = await _dbContext.Users
                .AsNoTracking()
                .AnyAsync(u => u.Email == email);

            if (exists)
            {
                throw new AppException(HttpStatusCode.BadRequest, 409, "Email already exists.");
            }
        }

        private static string GetPersonalCacheKey(string email) => $"{PersonalCacheKeyPrefix}{email}";

        private static string GetBusinessCacheKey(string email) => $"{BusinessCacheKeyPrefix}{email}";

        private static string GenerateOtp() =>
            RandomNumberGenerator.GetInt32(100000, 1000000).ToString();

        private static string NormalizeEmail(string email) =>
            email.Trim().ToLowerInvariant();

        private static string BuildOtpEmailBody(string displayName, string otp, string verificationPurpose) =>
            $@"
                <p>Hello <strong>{System.Net.WebUtility.HtmlEncode(displayName)}</strong>,</p>
                <p>Your OTP to verify the {System.Net.WebUtility.HtmlEncode(verificationPurpose)} is:</p>
                <h2 style='letter-spacing:8px;color:#2563eb'>{otp}</h2>
                <p>The code expires in <strong>{OtpExpiryMinutes} minutes</strong>.</p>
                <p>If you did not request this registration, please ignore this email.</p>
                <br/>
                <p>Best regards,<br/>EbayClone Team</p>";

        private sealed class PendingPersonalRegistrationCacheItem
        {
            public string FirstName { get; set; } = string.Empty;
            public string LastName { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
            public string? PhoneNumber { get; set; }
            public string Otp { get; set; } = string.Empty;
            public DateTime CreatedAtUtc { get; set; }
        }

        private sealed class PendingBusinessRegistrationCacheItem
        {
            public string BusinessName { get; set; } = string.Empty;
            public string BusinessEmail { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
            public string? Country { get; set; }
            public string Otp { get; set; } = string.Empty;
            public DateTime CreatedAtUtc { get; set; }
        }
    }
}
