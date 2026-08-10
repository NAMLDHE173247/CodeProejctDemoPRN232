using EbayClone.Options;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;
using System.Net;

namespace EbayClone.Filters
{
    public class InternalIpFilterAttribute : ActionFilterAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext context)
        {
            var remoteIp = context.HttpContext.Connection.RemoteIpAddress;

            if (remoteIp == null)
            {
                context.Result = new ForbidResult();
                return;
            }

            var securitySettings = context.HttpContext.RequestServices
                .GetRequiredService<IOptions<SecuritySettings>>()
                .Value;

            if (!IsInternalIp(remoteIp) && !IsAllowedIp(remoteIp, securitySettings.AllowedIps))
            {
                context.Result = new NotFoundResult();
                return;
            }

            base.OnActionExecuting(context);
        }

        private static bool IsInternalIp(IPAddress ip)
        {
            if (IPAddress.IsLoopback(ip))
            {
                return true;
            }

            if (ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork)
            {
                var bytes = ip.GetAddressBytes();

                if (bytes[0] == 10) return true;
                if (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) return true;
                if (bytes[0] == 192 && bytes[1] == 168) return true;
            }

            if (ip.IsIPv4MappedToIPv6)
            {
                return IsInternalIp(ip.MapToIPv4());
            }

            return false;
        }

        private static bool IsAllowedIp(IPAddress ip, IEnumerable<string> allowedIpPatterns)
        {
            if (ip.IsIPv4MappedToIPv6)
            {
                ip = ip.MapToIPv4();
            }

            var ipText = ip.ToString();

            foreach (var pattern in allowedIpPatterns)
            {
                if (string.IsNullOrWhiteSpace(pattern))
                {
                    continue;
                }

                var normalizedPattern = pattern.Trim();
                if (string.Equals(ipText, normalizedPattern, StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }

                if (ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork &&
                    MatchesIpv4Wildcard(ipText, normalizedPattern))
                {
                    return true;
                }
            }

            return false;
        }

        private static bool MatchesIpv4Wildcard(string ipText, string pattern)
        {
            var ipParts = ipText.Split('.', StringSplitOptions.RemoveEmptyEntries);
            var patternParts = pattern.Split('.', StringSplitOptions.RemoveEmptyEntries);

            if (ipParts.Length != 4 || patternParts.Length != 4)
            {
                return false;
            }

            for (var i = 0; i < 4; i++)
            {
                if (patternParts[i].Equals("x", StringComparison.OrdinalIgnoreCase) ||
                    patternParts[i] == "*")
                {
                    continue;
                }

                if (!string.Equals(ipParts[i], patternParts[i], StringComparison.OrdinalIgnoreCase))
                {
                    return false;
                }
            }

            return true;
        }
    }
}
