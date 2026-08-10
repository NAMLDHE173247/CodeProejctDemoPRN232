using Azure.Core;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.Authentication.request;
using EbayClone.dto.Authentication.response;
using EbayClone.Model;
using EbayClone.Queue;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EbayClone.Controllers.Authentication
{
    [Route("api/auth")]
    [ApiController]
    public class AuthenticationController : ControllerBase
    {
        private readonly IJwtSerivice _jwtSerivice;
        private readonly IUserService _userService;
        private readonly IEmailService _emailService;
        private readonly IPersonalRegistrationService _personalRegistrationService;
        private readonly NotificationChannelQueue _notificationQueue;
        private readonly ITwoFactorService _twoFactorService;
        private readonly ITrackingService _trackingService;
        public AuthenticationController(
            IJwtSerivice jwtSerivice,
            IUserService userService,
            IEmailService emailService,
            IPersonalRegistrationService personalRegistrationService,
            ITwoFactorService twoFactorService,
            NotificationChannelQueue notificationChannelQueue,
            ITrackingService trackingService)
        {
            _jwtSerivice = jwtSerivice;
            _userService = userService;
            _emailService = emailService;
            _personalRegistrationService = personalRegistrationService;
            _notificationQueue = notificationChannelQueue;
            _twoFactorService = twoFactorService;
            _trackingService = trackingService;
        }

        [HttpPost("register/personal")]
        public async Task<ActionResult<ApiResponse<PendingPersonalRegistrationResponseDto>>> RegisterPersonal([FromBody] RegisterPersonalAccountRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var result = await _personalRegistrationService.BeginRegistrationAsync(request);

            return Ok(new ApiResponse<PendingPersonalRegistrationResponseDto>
            {
                Status = "PendingVerification",
                Code = 200,
                Data = result
            });
        }

        [HttpGet("check-email")]
        public async Task<ActionResult<ApiResponse<object>>> CheckEmailExists([FromQuery] string email)
        {
            if (string.IsNullOrWhiteSpace(email))
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 400,
                    Data = new { message = "Email is required." }
                });
            }

            var exists = await _userService.EmailExistsAsync(email);

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = new
                {
                    email = email.Trim(),
                    exists,
                    available = !exists
                }
            });
        }

        [HttpPost("register/personal/verify-otp1")]
        public async Task<ActionResult<ApiResponse<RegisterAccountResponseDto>>> VerifyPersonalRegistrationOtp([FromBody] VerifyOtpRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var result = await _personalRegistrationService.VerifyOtpAsync(request);
            var user = await _userService.GetUserByEmailAsync(result.Email);

            result.AccessToken = _jwtSerivice.GenerateAccessToken(user);
            result.RefreshToken = await _jwtSerivice.GenerateFressToken(user);

            return Ok(new ApiResponse<RegisterAccountResponseDto>
            {
                Status = "Success",
                Code = 201,
                Data = result
            });
        }

        [HttpPost("register/business")]
        public async Task<ActionResult<ApiResponse<PendingPersonalRegistrationResponseDto>>> RegisterBusiness([FromBody] RegisterBusinessAccountRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var result = await _personalRegistrationService.BeginBusinessRegistrationAsync(request);

            return Ok(new ApiResponse<PendingPersonalRegistrationResponseDto>
            {
                Status = "PendingVerification",
                Code = 200,
                Data = result
            });
        }

        [HttpPost("register/business/verify-otp")]
        public async Task<ActionResult<ApiResponse<RegisterAccountResponseDto>>> VerifyBusinessRegistrationOtp([FromBody] VerifyOtpRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var result = await _personalRegistrationService.VerifyBusinessOtpAsync(request);
            var user = await _userService.GetUserByEmailAsync(result.Email);

            result.AccessToken = _jwtSerivice.GenerateAccessToken(user);
            result.RefreshToken = await _jwtSerivice.GenerateFressToken(user);

            return Ok(new ApiResponse<RegisterAccountResponseDto>
            {
                Status = "Success",
                Code = 201,
                Data = result
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] AccountRequestDto accountRequest)
        {
            User user  = await _userService.GetUserAsync(accountRequest);

            if (user.Status == Constants.UserStatus.Banned)
            {
                return StatusCode(403, new ApiResponse<string> { Status = "FORBIDDEN", Code = 403, Data = "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ." });
            }

            if (user.IsTwoFactorEnabled)
            {
                if (string.IsNullOrEmpty(accountRequest.TwoFactorCode))
                {
                    return Ok(new ApiResponse<object> { Status = "RequiresTwoFactor", Code = 202, Data = new { msg = "Yêu cầu nhập mã code Google Authenticator." } });
                }
                else
                {
                    if (!_twoFactorService.ValidateCode(user.TwoFactorSecret, accountRequest.TwoFactorCode))
                    {
                        return BadRequest(new ApiResponse<object> { Status = "Error", Code = 400, Data = "Mã 2FA không chính xác." });
                    }
                }
            }

            string accessToken = _jwtSerivice.GenerateAccessToken(user);
            string refresToken = await _jwtSerivice.GenerateFressToken(user);
            TokenResponseDto tokenResponseDto = new TokenResponseDto { AccessToken = accessToken, RefreshToken = refresToken };
            
            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { user.Id },
                Title = NotificationTemplates.LoginSuccessTitle,
                Content = NotificationTemplates.LoginSuccessContent,
                SendEmail = true
            });
            return Ok(new ApiResponse<TokenResponseDto> { Status = Success.LOGIN.Status, Code = Success.LOGIN.Code, Data = tokenResponseDto });
        }

        [Authorize]
        [HttpGet("test")]
        public IActionResult GetTest()
        {
            return Ok();
        }

        [HttpPost("refresh")]
        public async Task<ActionResult<ApiResponse<TokenResponseDto>>> Refresh([FromBody] RefreshTokenRequestDto refreshTokenRequestDto)
        {
            User user = await _jwtSerivice.GetUserFromRefreshTokenAsync(refreshTokenRequestDto);
            string accessToken = _jwtSerivice.GenerateAccessToken(user);
            string refreshToken = await _jwtSerivice.GenerateFressToken(user);
            return Ok(new ApiResponse<TokenResponseDto>
            {
                Status = Success.REFRESH_TOKEN.Status,
                Code = Success.REFRESH_TOKEN.Code,
                Data = new TokenResponseDto { AccessToken = accessToken, RefreshToken = refreshToken },
            });
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
            _jwtSerivice.InvokeRefreshToken(userId);
            return Ok(new ApiResponse<string>
            {
                Status = Success.INVOKE_TOKEN.Status,
                Code = Success.INVOKE_TOKEN.Code,
                Data = "Logout success"
            });
        }

        // ======================= FORGOT PASSWORD =======================

        [HttpPost("forgot-password")]
        public async Task<ActionResult<ApiResponse<object>>> ForgotPassword(
              [FromBody] ForgotPasswordRequestDto request)
        {
            var user = await _userService.GetUserByEmailAsync(request.Email);

            // Sinh OTP và lưu cache 5 phút
            var otp = await _jwtSerivice.StoreOtpAsync(request.Email);

            // Gửi OTP qua email
            var subject = "[EbayClone] Mã xác nhận đặt lại mật khẩu";
            var body = $@"
                <p>Xin chào <strong>{user.Name ?? user.Email}</strong>,</p>
                <p>Mã OTP để đặt lại mật khẩu của bạn là:</p>
                <h2 style='letter-spacing:8px;color:#2563eb'>{otp}</h2>
                <p>Mã có hiệu lực trong <strong>5 phút</strong>. Không chia sẻ mã này với bất kỳ ai.</p>
                <p>Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
                <br/>
                <p>Trân trọng,<br/>EbayClone Team</p>
            ";

            await _emailService.SendAsync(request.Email, subject, body);

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = new { message = "Mã OTP đã được gửi đến email của bạn" }
            });
        }

        // ======================= VERIFY OTP =======================

        [HttpPost("verify-otp")]
        public async Task<ActionResult<ApiResponse<object>>> VerifyOtp(
              [FromBody] VerifyOtpRequestDto request)
        {
            var user = await _userService.GetUserByEmailAsync(request.Email);

            if (!_jwtSerivice.VerifyOtpAndGetResetToken(request.Email, request.Otp, user.Id, out string resetToken))
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 400,
                    Data = new { message = "Mã OTP không đúng hoặc đã hết hạn" }
                });
            }

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = new { resetToken }
            });
        }

        // ======================= RESET PASSWORD =======================

        [HttpPost("reset-password")]
        public async Task<ActionResult<ApiResponse<object>>> ResetPassword(
              [FromBody] ResetPasswordRequestDto request)
        {
            if (!_jwtSerivice.ValidateResetPasswordToken(request.ResetToken, out int userId))
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 400,
                    Data = new { message = "Reset token không hợp lệ hoặc đã hết hạn" }
                });
            }

            await _userService.UpdatePasswordAsync(userId, request.NewPassword);

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = new { message = "Đổi mật khẩu thành công" }
            });
        }
    }
}
