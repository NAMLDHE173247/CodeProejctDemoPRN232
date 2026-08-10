using Microsoft.AspNetCore.SignalR;
using System.Linq;
using System.Threading.Tasks;
using System;

namespace EbayClone.Hub
{
    public class DisputeHub : Microsoft.AspNetCore.SignalR.Hub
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
                await Groups.AddToGroupAsync(Context.ConnectionId, GetUserGroupName(userId));
            }

            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception exception)
        {
            var userId = GetCurrentUserId(Context);

            if (!string.IsNullOrEmpty(userId))
            {
                await Groups.RemoveFromGroupAsync(Context.ConnectionId, GetUserGroupName(userId));
            }

            await base.OnDisconnectedAsync(exception);
        }

        public async Task JoinDisputeGroup(string disputeId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, disputeId);
        }

        public async Task LeaveDisputeGroup(string disputeId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, disputeId);
        }

        public async Task JoinOrderGroup(string orderId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, GetOrderGroupName(orderId));
        }

        public async Task LeaveOrderGroup(string orderId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, GetOrderGroupName(orderId));
        }

        public async Task JoinAdminDisputesGroup()
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, GetAdminGroupName());
        }

        public async Task LeaveAdminDisputesGroup()
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, GetAdminGroupName());
        }

        public static string GetUserGroupName(int userId) => GetUserGroupName(userId.ToString());

        public static string GetUserGroupName(string userId) => $"dispute-user-{userId}";

        public static string GetOrderGroupName(int orderId) => GetOrderGroupName(orderId.ToString());

        public static string GetOrderGroupName(string orderId) => $"dispute-order-{orderId}";

        public static string GetAdminGroupName() => "dispute-admins";
    }
}
