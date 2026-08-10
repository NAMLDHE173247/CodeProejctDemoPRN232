using EbayClone.Constants;
using EbayClone.Models;
using EbayClone.Options;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Options;
using System.Diagnostics;
using System.Security.Claims;

namespace EbayClone.Middlewares
{
    public class RequestTelemetryMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ApiRequestLoggingOptions _options;
        private readonly ILogger<RequestTelemetryMiddleware> _logger;

        public RequestTelemetryMiddleware(
            RequestDelegate next,
            IOptions<ApiRequestLoggingOptions> options,
            ILogger<RequestTelemetryMiddleware> logger)
        {
            _next = next;
            _options = options.Value;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context, IApiRequestLogBuffer buffer)
        {
            if (!ShouldTrack(context))
            {
                await _next(context);
                return;
            }

            var startedAtUtc = DateTime.UtcNow;
            var stopwatch = Stopwatch.StartNew();

            await _next(context);

            stopwatch.Stop();

            var durationMs = (int)Math.Min(stopwatch.ElapsedMilliseconds, int.MaxValue);
            var item = new ApiRequestTelemetryItem
            {
                TraceId = context.TraceIdentifier,
                CreatedAtUtc = startedAtUtc,
                Method = Trim(context.Request.Method, 16) ?? "UNKNOWN",
                RouteTemplate = ResolveRouteTemplate(context),
                Path = Trim(context.Request.Path.Value, _options.MaxTrackedPathLength) ?? "/",
                StatusCode = context.Response.StatusCode,
                DurationMs = durationMs,
                UserId = ResolveUserId(context.User),
                IpAddress = ResolveIpAddress(context),
                UserAgent = ResolveUserAgent(context),
                ExceptionType = context.Items[HttpContextItemKeys.TelemetryExceptionType]?.ToString(),
                ErrorCode = context.Items[HttpContextItemKeys.TelemetryErrorCode]?.ToString(),
                IsSlowRequest = durationMs >= _options.SlowRequestThresholdMs
            };

            if (!buffer.TryQueue(item))
            {
                _logger.LogWarning(
                    "Api request telemetry buffer is full. Dropping request log for {Method} {Path} with status {StatusCode}",
                    item.Method,
                    item.Path,
                    item.StatusCode);
            }
        }

        private bool ShouldTrack(HttpContext context)
        {
            if (!_options.Enabled)
            {
                return false;
            }

            var path = context.Request.Path.Value ?? string.Empty;

            if (_options.SkipOptionsRequests &&
                HttpMethods.IsOptions(context.Request.Method))
            {
                return false;
            }

            if (_options.OnlyLogApiRequests &&
                !path.StartsWith(_options.ApiPathPrefix, StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            return !_options.ExcludedPathPrefixes.Any(prefix =>
                path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase));
        }

        private string ResolveRouteTemplate(HttpContext context)
        {
            if (context.GetEndpoint() is RouteEndpoint routeEndpoint)
            {
                return Trim(routeEndpoint.RoutePattern.RawText, 256) ?? Trim(context.Request.Path.Value, 256) ?? "/";
            }

            return Trim(context.Request.Path.Value, 256) ?? "/";
        }

        private int? ResolveUserId(ClaimsPrincipal user)
        {
            if (user.Identity?.IsAuthenticated != true)
            {
                return null;
            }

            var claim = user.FindFirst(ClaimTypes.NameIdentifier) ?? user.FindFirst("userId");
            if (claim == null || !int.TryParse(claim.Value, out var userId))
            {
                return null;
            }

            return userId;
        }

        private string? ResolveIpAddress(HttpContext context)
        {
            if (!_options.CaptureIpAddress)
            {
                return null;
            }

            return Trim(context.Connection.RemoteIpAddress?.ToString(), 64);
        }

        private string? ResolveUserAgent(HttpContext context)
        {
            if (!_options.CaptureUserAgent)
            {
                return null;
            }

            return Trim(context.Request.Headers.UserAgent.ToString(), _options.MaxUserAgentLength);
        }

        private static string? Trim(string? value, int maxLength)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                return value;
            }

            return value.Length <= maxLength
                ? value
                : value.Substring(0, maxLength);
        }
    }
}
