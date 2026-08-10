using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.EntityFrameworkCore;
using EbayClone.dto.Authentication.request;
using EbayClone.CustomException;
using EbayClone.Constants;

namespace EbayClone.Services.Imp
{
    public class JwtService : IJwtSerivice
    {
        private readonly string jwt_signer_key;
        private readonly int access_token_duration;
        private readonly int refresh_token_duration;
        private readonly SQLServerDBContext _context;
        private readonly IMemoryCache _cache;

        public JwtService(SQLServerDBContext context, IConfiguration configuration, IMemoryCache cache)
        {
            jwt_signer_key = configuration["jwt_signer_key"];
            access_token_duration = int.Parse(configuration["access_token_duration"] ?? "3600");
            refresh_token_duration = int.Parse(configuration["refresh_token_duration"] ?? "604800");
            _context = context;
            _cache = cache;
        }
        public string GenerateAccessToken(User user)
        {
            var signKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt_signer_key));
            var creds = new SigningCredentials(signKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim(ClaimTypes.Name, user.Name ?? ""),
                new Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: "ebayclone",
                audience: "member",
                claims: claims,
                expires: DateTime.UtcNow.AddSeconds(access_token_duration),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public async Task<string> GenerateFressToken(User user)
        {
            string token = Guid.NewGuid().ToString().Substring(0, 8);
            string deviceId = Guid.NewGuid().ToString().Substring(0, 8);
            RefreshToken newRefreshToken = new RefreshToken
            {
                Token = token,
                ExpireTime = DateTime.UtcNow.AddSeconds(refresh_token_duration),
                IsEnable = true,
                UserId = user.Id,
                IpLocate = deviceId
            };
            //invoke all token
            await InvokeRefreshToken(user.Id);
            //lưu vào db
            await _context.RefreshTokens.AddAsync(newRefreshToken);
            await _context.SaveChangesAsync();
            return token;
        }

        public async Task<User> GetUserFromRefreshTokenAsync(RefreshTokenRequestDto refreshTokenRequestDto)
        {
            var token = await _context.RefreshTokens
                .Include(x => x.User)
                .Where(x => x.Token.Equals(refreshTokenRequestDto.RefreshToken) && x.IpLocate.Equals(refreshTokenRequestDto.DeviceId) && x.IsEnable == true)
                .FirstOrDefaultAsync();
            if (token == null)
            {
                throw new AppException(Fail.INVALID_REFRESH_TOKEN);
            }
            else
            {
                return token.User;
            }
        }

        public async Task InvokeRefreshToken(int userId)
        {
            List<RefreshToken> refreshTokens =await _context.RefreshTokens.Where(x => x.UserId == userId).ToListAsync();
            foreach (RefreshToken refreshToken in refreshTokens)
            {
                refreshToken.IsEnable = false;
            }
            await _context.SaveChangesAsync();
        }

        public bool IsValidAccessToken(string accessToken, out ClaimsPrincipal claimsPrincipal)
        {
            JwtSecurityTokenHandler securityTokenHandler = new JwtSecurityTokenHandler();
            TokenValidationParameters parameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = "ebayclone",
                ValidateAudience = true,
                ValidAudience = "member",
                ValidateLifetime = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt_signer_key)),
                ClockSkew = TimeSpan.Zero,
            };
            try
            {
                SecurityToken? token;
                claimsPrincipal = securityTokenHandler.ValidateToken(accessToken, parameters, out token);
                return true;
            }
            catch
            {
                claimsPrincipal = null;
                return false;
            }

        }

        public string GenerateResetPasswordToken(User user)
        {
            var signKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt_signer_key));
            var creds = new SigningCredentials(signKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim("purpose", "reset_password"),
                new Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
             };

            var token = new JwtSecurityToken(
                issuer: "ebayclone",
                audience: "reset_password",
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(10),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }


        public bool ValidateResetPasswordToken(string token, out int userId)
        {
            userId = 0;

            var handler = new JwtSecurityTokenHandler();
            var parameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = "ebayclone",
                ValidateAudience = true,
                ValidAudience = "reset_password",
                ValidateLifetime = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt_signer_key)),
                ClockSkew = TimeSpan.Zero
            };

            try
            {
                var principal = handler.ValidateToken(token, parameters, out _);

                var purpose = principal.Claims.FirstOrDefault(x => x.Type == "purpose")?.Value;
                if (purpose != "reset_password") return false;

                var subClaim = principal.Claims.FirstOrDefault(x => 
                    x.Type == ClaimTypes.NameIdentifier || 
                    x.Type == System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);

                if (subClaim == null) return false;

                userId = int.Parse(subClaim.Value);

                return true;
            }
            catch
            {
                return false;
            }
        }
        public async Task<string> StoreOtpAsync(string email)
        {
            // Sinh OTP 6 số ngẫu nhiên
            int otpInt = new Random().Next(100000, 999999);
            string otp = otpInt.ToString();

            // Lưu vào cache, key = "otp_{email}", hết hạn sau 5 phút
            var cacheKey = $"otp_{email}";
            _cache.Set(cacheKey, otp, TimeSpan.FromMinutes(5));

            return otp;
        }

        public bool VerifyOtpAndGetResetToken(string email, string otp, int userId, out string resetToken)
        {
            resetToken = string.Empty;
            var cacheKey = $"otp_{email}";

            if (!_cache.TryGetValue(cacheKey, out string? storedOtp))
                return false; // OTP đã hết hạn hoặc không tồn tại

            if (storedOtp != otp)
                return false; // OTP sai

            // OTP đúng → xóa khỏi cache (dùng 1 lần)
            _cache.Remove(cacheKey);

            // Tạo resetToken JWT ngắn hạn (10 phút)
            var signKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt_signer_key));
            var creds = new SigningCredentials(signKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub, userId.ToString()),
                new Claim("purpose", "reset_password"),
                new Claim(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: "ebayclone",
                audience: "reset_password",
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(10),
                signingCredentials: creds
            );

            resetToken = new JwtSecurityTokenHandler().WriteToken(token);
            return true;
        }


    }
}
