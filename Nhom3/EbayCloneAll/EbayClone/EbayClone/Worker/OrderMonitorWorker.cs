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
    public class OrderMonitorWorker : BackgroundService
    {
        private readonly ILogger<OrderMonitorWorker> _logger;
        private readonly IServiceProvider _serviceProvider;

        private readonly TimeSpan _checkInterval = TimeSpan.FromHours(12);

        public OrderMonitorWorker(ILogger<OrderMonitorWorker> logger, IServiceProvider serviceProvider)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Order Monitor Worker (Stuck Orders) is starting.");

            using var timer = new PeriodicTimer(_checkInterval);

            while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await ProcessStuckOrdersAsync(stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred while monitoring stuck orders.");
                }
            }
        }

        private async Task ProcessStuckOrdersAsync(CancellationToken stoppingToken)
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();
            var notificationQueue = scope.ServiceProvider.GetRequiredService<NotificationChannelQueue>();

            _logger.LogInformation("🔍 Scanning for stuck orders...");

            // Cảnh báo sau 7 ngày
            var stuckOrdersToWarn = await dbContext.Orders
                .Where(o => (o.Status == (int)OrderStatus.PendingPayment || o.Status == (int)OrderStatus.AwaitingConfirm)
                         && o.CreateAt <= DateTime.Now.AddDays(-7)
                         // Thêm dk && ShippingInfor == null nếu cần
                         && o.AdminWarnedSellerAt == null)
                .ToListAsync(stoppingToken);

            foreach (var order in stuckOrdersToWarn)
            {
                order.AdminWarnedSellerAt = DateTime.Now;
                string content = NotificationTemplates.FormatMessage(NotificationTemplates.SystemWarningSellerContent, order.Id);

                await notificationQueue.QueueNotificationAsync(new NotificationMessage
                {
                    TargetUserIds = new System.Collections.Generic.List<int> { order.SellerId },
                    Title = NotificationTemplates.SystemWarningSellerTitle,
                    Content = content,
                    SendEmail = true
                }, stoppingToken);

                _logger.LogInformation($"[OrderMonitor] Warned Seller {order.SellerId} for stuck order #{order.Id}");
            }

            // Tự động mở Dispute sau 10 ngày (3 ngày sau khi cảnh báo)
            var stuckOrdersToDispute = await dbContext.Orders
                .Where(o => (o.Status == (int)OrderStatus.PendingPayment || o.Status == (int)OrderStatus.AwaitingConfirm)
                         && o.AdminWarnedSellerAt <= DateTime.Now.AddDays(-3)
                         && !o.IsAdminIntervened)
                .ToListAsync(stoppingToken);

            foreach (var order in stuckOrdersToDispute)
            {
                order.IsAdminIntervened = true;
                order.Status = (int)OrderStatus.Disputed; // 15

                var dispute = new Dispute
                {
                    OrderId = order.Id,
                    RaisedById = order.BuyerId,
                    Reason = "Late Shipment",
                    Description = "System automatically generated dispute due to seller's failure to ship within 10 days.",
                    Status = "Pending",
                    DisputeType = "Delivery Problem",
                    CreateAt = DateTime.Now
                };

                dbContext.Disputes.Add(dispute);

                string alertContent = NotificationTemplates.FormatMessage(NotificationTemplates.SystemAutoDisputeCreatedContent, order.Id);

                await notificationQueue.QueueNotificationAsync(new NotificationMessage
                {
                    TargetUserIds = new System.Collections.Generic.List<int> { order.SellerId },
                    Title = NotificationTemplates.SystemAutoDisputeCreatedTitle,
                    Content = alertContent,
                    SendEmail = true
                }, stoppingToken);

                await notificationQueue.QueueNotificationAsync(new NotificationMessage
                {
                    TargetUserIds = new System.Collections.Generic.List<int> { order.BuyerId },
                    Title = NotificationTemplates.SystemAutoDisputeCreatedTitle,
                    Content = alertContent,
                    SendEmail = true
                }, stoppingToken);

                _logger.LogInformation($"[OrderMonitor] Auto-Created Dispute for strictly stuck order #{order.Id}");
            }

            if (stuckOrdersToWarn.Any() || stuckOrdersToDispute.Any())
            {
                await dbContext.SaveChangesAsync(stoppingToken);
            }
        }
    }
}
