using Microsoft.AspNetCore.SignalR;
using System.Linq;
using System.Threading.Tasks;
using System;

namespace EbayClone.Hub
{
    // [Authorize] // Uncomment when JWT configuration is perfectly aligned with SignalR
    public class NotificationHub : Microsoft.AspNetCore.SignalR.Hub
    {
        private static string? GetCurrentUserId(HubCallerContext context)
        {
            return context.User?.Claims.FirstOrDefault(c =>
                c.Type == "id" ||
                c.Type == "sub" ||
                c.Type == System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        }

        public override async Task OnConnectedAsync()
        {
            var userId = GetCurrentUserId(Context);

            if (!string.IsNullOrEmpty(userId))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, userId);
            }

            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception exception)
        {
            var userId = GetCurrentUserId(Context);

            if (!string.IsNullOrEmpty(userId))
            {
                await Groups.RemoveFromGroupAsync(Context.ConnectionId, userId);
            }

            await base.OnDisconnectedAsync(exception);
        }
    }
}
