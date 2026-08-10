using Azure.Core;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authentication;
using System.Security.Claims;

namespace EbayClone.Middlewares
{
    public class AuthenticationMiddleware
    {
        private readonly RequestDelegate _next;
        public AuthenticationMiddleware(RequestDelegate next)
        {
            _next = next;
        }
        public async Task InvokeAsync(HttpContext context, IJwtSerivice _jwtSerivice)
        {
            var excludedPaths = new[]
            {
                "/api/auth/register",
                "/api/auth/check-email",
                "/api/auth/register/personal/verify-otp",
                "/api/auth/login",
                "/api/auth/refresh",
                "/api/auth/forgot-password",
                "/api/auth/verify-otp",
                "/api/auth/reset-password",
                "/api/stress",
                "/api/feedback",
                "/api/sms"
            };

            if (excludedPaths.Any(p => context.Request.Path.StartsWithSegments(p, StringComparison.OrdinalIgnoreCase)))
            {
                await _next(context);
                return;
            }

            // Mở khoá (Bypass) cho phép Khách xem danh sách Sản phẩm và Chi tiết Sản phẩm
            if (context.Request.Method.Equals("GET", StringComparison.OrdinalIgnoreCase) && 
                context.Request.Path.StartsWithSegments("/api/products", StringComparison.OrdinalIgnoreCase))
            {
                await _next(context);
                return;
            }

            string accessToken = null;
            if (context.Request.Path.StartsWithSegments("/hubs") && context.Request.Query.ContainsKey("access_token"))
            {
                accessToken = context.Request.Query["access_token"];
            }
            else
            {
                try
                {
                    var authHeader = context.Request.Headers["Authorization"].ToString();
                    if (!string.IsNullOrEmpty(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
                    {
                        accessToken = authHeader.Substring(7);
                    }
                }
                catch
                {
                    accessToken = null;
                }
            }
            if (!string.IsNullOrEmpty(accessToken) && _jwtSerivice.IsValidAccessToken(accessToken, out ClaimsPrincipal claims))
            {
                context.User = claims;
                await _next(context); 
                return;
            }
            else
            {
                throw new AppException(Fail.EXPIRE_TOKEN);
            }
        }
    }
}
