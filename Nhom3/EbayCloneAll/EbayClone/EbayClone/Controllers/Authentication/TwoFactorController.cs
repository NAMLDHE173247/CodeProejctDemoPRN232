using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.Authentication.request;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.Threading.Tasks;

namespace EbayClone.Controllers.Authentication
{
    [Route("api/2fa")]
    [ApiController]
    [Authorize]
    public class TwoFactorController : ControllerBase
    {
        private readonly ITwoFactorService _twoFactorService;
        private readonly SQLServerDBContext _dbContext;

        public TwoFactorController(ITwoFactorService twoFactorService, SQLServerDBContext dbContext)
        {
            _twoFactorService = twoFactorService;
            _dbContext = dbContext;
        }

        [HttpGet("setup")]
        public async Task<IActionResult> SetupTwoFactor()
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdStr)) return Unauthorized();
            
            var userId = int.Parse(userIdStr);
            var user = await _dbContext.Users.FindAsync(userId);
            
            if (user == null) return Unauthorized(new ApiResponse<object> { Status = "Error", Code = 401, Data = "User not found" });

            if (string.IsNullOrEmpty(user.TwoFactorSecret))
            {
                user.TwoFactorSecret = _twoFactorService.GenerateSecretKey();
                await _dbContext.SaveChangesAsync();
            }

            var uri = _twoFactorService.GetAuthenticatorUri(user.Email, user.TwoFactorSecret);

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = new { AuthenticatorUri = uri, SecretKey = user.TwoFactorSecret, IsEnabled = user.IsTwoFactorEnabled }
            });
        }

        [HttpPost("verify-setup")]
        public async Task<IActionResult> VerifySetup([FromBody] VerifyTwoFactorDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdStr)) return Unauthorized();

            var userId = int.Parse(userIdStr);
            var user = await _dbContext.Users.FindAsync(userId);
            
            if (user == null) return Unauthorized(new ApiResponse<object> { Status = "Error", Code = 401, Data = "User not found" });

            bool isValid = _twoFactorService.ValidateCode(user.TwoFactorSecret, dto.Code);
            if (!isValid)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 400,
                    Data = "Mã xác thực không chính xác. Có thể mã đã hết hạn."
                });
            }

            user.IsTwoFactorEnabled = true;
            await _dbContext.SaveChangesAsync();

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = "Cài đặt tính năng 2FA thành công."
            });
        }
        
        [HttpPost("disable")]
        public async Task<IActionResult> DisableTwoFactor()
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdStr)) return Unauthorized();

            var userId = int.Parse(userIdStr);
            var user = await _dbContext.Users.FindAsync(userId);
            
            if (user == null) return Unauthorized(new ApiResponse<object> { Status = "Error", Code = 401, Data = "User not found" });

            user.IsTwoFactorEnabled = false;
            user.TwoFactorSecret = null;
            await _dbContext.SaveChangesAsync();

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = "Đã tắt tính năng 2FA thành công."
            });
        }
    }
}
