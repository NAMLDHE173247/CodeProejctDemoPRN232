using Microsoft.AspNetCore.SignalR;

namespace EbayClone.Hub
{
    public class ReportHub : Microsoft.AspNetCore.SignalR.Hub
    {
        public async Task JoinReportList()
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "ReportList");
        }

        public async Task LeaveReportList()
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, "ReportList");
        }

        public async Task JoinReportDetail(int reportId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, reportId.ToString());
        }

        public async Task LeaveReportDetail(int reportId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, reportId.ToString());
        }
    }
}