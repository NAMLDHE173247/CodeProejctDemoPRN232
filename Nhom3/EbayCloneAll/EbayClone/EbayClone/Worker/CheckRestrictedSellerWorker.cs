using EbayClone.Constants;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using EbayClone.Enum;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using EbayClone.Queue;

namespace EbayClone.Worker
{
    public class CheckSuspendSellerWorker : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<CheckSuspendSellerWorker> _logger;

        public CheckSuspendSellerWorker(
            IServiceScopeFactory scopeFactory,
            ILogger<CheckSuspendSellerWorker> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("CheckSuspendSellerWorker started");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await ProcessStores();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Worker error");
                }

                await Task.Delay(TimeSpan.FromDays(5), stoppingToken);
            }
        }

        private async Task ProcessStores()
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();
            var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();
            var _notificationQueue = scope.ServiceProvider.GetRequiredService<NotificationChannelQueue>();   
            var trustSafetyService = scope.ServiceProvider.GetRequiredService<ISellerTrustSafetyService>();

            var now = DateTime.UtcNow;

            var stores = await db.Stores
                .Include(s => s.User)
                    .ThenInclude(u => u.BankAccounts)
                .ToListAsync();

            foreach (var store in stores)
            {
                if (store.User == null) continue;

                // ====== PHẦN 1: CHECK VI PHẠM (Quét 5 ngày 1 lần - worker interval) ======
                if (store.User.Status == UserStatus.Active)
                {
                    var threeDaysAgo = now.AddDays(-3);
                    var hasMissingInfoProducts = await db.Products
                        .AnyAsync(p => p.StoreId == store.Id && p.CreatedAt <= threeDaysAgo && p.ApprovalStatus != 1);

                    var hasNoBankAccounts = store.User.BankAccounts == null || !store.User.BankAccounts.Any();
                    
                    var hasWrongCategoryReports = await db.ProductReports
                        .AnyAsync(r => (r.Reason == ReportReason.WrongCategory || r.Reason == ReportReason.MisleadingInformation) && r.Product.StoreId == store.Id && r.Status == ReportStatus.Approved);

                    if (hasMissingInfoProducts || hasNoBankAccounts || hasWrongCategoryReports)
                    {
                        store.User.Status = UserStatus.Restricted;
                        _logger.LogWarning("Restricted user {userId} due to violation. MissingInfo: {mi}, NoBank: {nb}, WrongCat: {wc}", store.UserId, hasMissingInfoProducts, hasNoBankAccounts, hasWrongCategoryReports);

                        string reason = "";
                        if (hasMissingInfoProducts) reason += "sản phẩm thiếu thông tin quá 3 ngày; ";
                        if (hasNoBankAccounts) reason += "thiếu thông tin ngân hàng; ";
                        if (hasWrongCategoryReports) reason += "có báo cáo sai danh mục chưa xử lý; ";
                        
                        reason = reason.TrimEnd(';', ' ');

                        await emailService.SendAsync(
                            store.User.Email,
                            "Your account is restricted",
                            $"Your store {store.Name} is restricted due to {reason}. Please resolve these issues to restore your account."
                        );

                        await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                        {
                            TargetUserIds = new System.Collections.Generic.List<int> { store.UserId },
                            Title = "Your account is restricted",
                            Content = $"Your store {store.Name} is restricted due to {reason}. Please resolve these issues to restore your account.",
                            SendEmail = true
                        });
                    }
                }
                // ====== RESTORE (Restricted -> Active) ======
                else if (store.User.Status == UserStatus.Restricted)
                {
                    var threeDaysAgo = now.AddDays(-3);
                    var hasMissingInfo = await db.Products
                        .AnyAsync(p => p.StoreId == store.Id && p.CreatedAt <= threeDaysAgo && p.ApprovalStatus != 1);
                    
                    var hasBankAccounts = store.User.BankAccounts != null && store.User.BankAccounts.Any();
                    
                    var hasNoWrongCategoryReports = !await db.ProductReports
                        .AnyAsync(r => r.Reason == ReportReason.WrongCategory && r.Product.StoreId == store.Id && r.Status == ReportStatus.Pending);

                    if (!hasMissingInfo && hasBankAccounts && hasNoWrongCategoryReports)
                    {
                        store.User.Status = UserStatus.Active;
                        _logger.LogInformation("Restored user {userId} to Active status", store.UserId);

                        await emailService.SendAsync(
                            store.User.Email,
                            "Your account is back to Active",
                            $"Your store {store.Name} has been restored to Active status. You can now post more products and your items are visible again."
                        );

                        await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                        {
                            TargetUserIds = new System.Collections.Generic.List<int> { store.UserId },
                            Title = "Your account is back to Active",
                            Content = $"Good news! Your store {store.Name} has been restored to Active status. You can now post more products and your items are visible again.",
                            SendEmail = true
                        });
                    }
                }

                // ====== PHẦN 2: CHECK HIỆU SUẤT (Mỗi 3 tháng 1 lần milestone) ======
                // Chỉ check cho những người không đạt chuẩn
                if (!store.IsTopRated && !store.IsAboveStandard && store.User.Status != UserStatus.Suspended)
                {
                    var months = (now - store.CreatedAt).TotalDays / 30;

                    // MAIL LẦN 1 (3 tháng)
                    if (IsExactMonth(store.CreatedAt, now, 3))
                    {
                        await emailService.SendAsync(
                            store.User.Email,
                            "Warning first time",
                            $"Store {store.Name} has not met the standards after 3 months"
                        );
                        await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                        {
                            TargetUserIds = new System.Collections.Generic.List<int> { store.UserId },
                            Title = "Your store has not met the standards after 3 months.",
                            Content = $"Your store {store.Name} has not met the standards after 3 months.",
                            SendEmail = true
                        });
                        _logger.LogInformation("Sent 3rd month warning to {email}", store.User.Email);
                    }
                    // MAIL LẦN 2 (6 tháng)
                    else if (IsExactMonth(store.CreatedAt, now, 6))
                    {
                        await emailService.SendAsync(
                            store.User.Email,
                            "Warning second time",
                            $"Store {store.Name} has not met the standards after 6 months"
                        );
                        _logger.LogInformation("Sent 6th month warning to {email}", store.User.Email);
                        await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
                        {
                            TargetUserIds = new System.Collections.Generic.List<int> { store.UserId },
                            Title = "Your store has not met the standards after 6 months.",
                            Content = $"Your store {store.Name} has not met the standards after 6 months.",
                            SendEmail = true
                        });
                    }
                    // SUSPEND (9 tháng)
                    else if (months >= 9)
                    {
                        await trustSafetyService.SuspendUserAsync(store.UserId, "thấp điểm hiệu suất (Low Performance) liên tục trong 9 tháng");
                    }
                }
            }

            await db.SaveChangesAsync();
        }

        private bool IsExactMonth(DateTime start, DateTime now, int targetMonths)
        {
            var targetDate = start.AddMonths(targetMonths);
            return Math.Abs((now - targetDate).TotalDays) < 5;
        }
    }
}
