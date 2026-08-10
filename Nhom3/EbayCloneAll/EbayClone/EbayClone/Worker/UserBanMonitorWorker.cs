using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using EbayClone.Constants;
using EbayClone.Model;
using EbayClone.dto.common;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using EbayClone.Queue;
using EbayClone.Enums;

namespace EbayClone.Worker
{
    public class UserBanMonitorWorker : BackgroundService
    {
        private readonly ILogger<UserBanMonitorWorker> _logger;
        private readonly IServiceProvider _serviceProvider;
        private readonly TimeSpan _checkInterval = TimeSpan.FromHours(6); // Check every 6 hours

        public UserBanMonitorWorker(ILogger<UserBanMonitorWorker> logger, IServiceProvider serviceProvider)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("User Ban Monitor Worker is starting.");

            using var timer = new PeriodicTimer(_checkInterval);

            while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await ProcessBannedSellerOrdersAsync(stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred while monitoring orders from banned sellers.");
                }
            }
        }

        private async Task ProcessBannedSellerOrdersAsync(CancellationToken stoppingToken)
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();
            var notificationQueue = scope.ServiceProvider.GetRequiredService<NotificationChannelQueue>();

            _logger.LogInformation("Scanning for orders from banned sellers...");

            // Find orders where seller is banned (Status = 0) and order is not yet completed/received (Status < 3)
            var ordersToCancel = await dbContext.Orders
                .Include(o => o.Seller)
                .Where(o => o.Seller.Status == 0 && o.Status < 3)
                .ToListAsync(stoppingToken);

            if (!ordersToCancel.Any())
            {
                _logger.LogInformation("No orders found from banned sellers.");
                return;
            }

            foreach (var order in ordersToCancel)
            {
                _logger.LogInformation($"[UserBanMonitor] Cancelling order #{order.Id} because seller {order.SellerId} is banned.");

                // Update order status to 7 (Cancelled/Refunded)
                order.Status = (int) OrderStatus.CanceledByAdmin;

                // Create a dispute automatically for record keeping
                var dispute = new Dispute
                {
                    OrderId = order.Id,
                    RaisedById = order.BuyerId,
                    Reason = "Banned Seller",
                    Description = "System automatically cancelled and refunded the order because the seller has been banned.",
                    Status = "Resolved",
                    AdminDecision = "Auto-refunded due to banned seller.",
                    DisputeType = "Cancellation",
                    CreateAt = DateTime.Now,
                    ResolvedAt = DateTime.Now
                };

                dbContext.Disputes.Add(dispute);

                // Notify the Buyer
                string buyerNotificationContent = $"Đơn hàng #{order.Id} của bạn đã bị hủy và hoàn tiền vì người bán vi phạm chính sách và bị khóa tài khoản.";
                
                await notificationQueue.QueueNotificationAsync(new NotificationMessage
                {
                    TargetUserIds = new System.Collections.Generic.List<int> { order.BuyerId },
                    Title = "Đơn hàng đã bị hủy (Người bán bị khóa)",
                    Content = buyerNotificationContent,
                    SendEmail = true
                }, stoppingToken);
            }

            await dbContext.SaveChangesAsync(stoppingToken);
            _logger.LogInformation($"[UserBanMonitor] Successfully processed {ordersToCancel.Count} orders.");
        }
    }
}
