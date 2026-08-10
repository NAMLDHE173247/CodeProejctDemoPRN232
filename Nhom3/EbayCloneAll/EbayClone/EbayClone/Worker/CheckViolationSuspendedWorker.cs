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
    public class CheckViolationSuspendedWorker : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<CheckViolationSuspendedWorker> _logger;

        public CheckViolationSuspendedWorker(
            IServiceScopeFactory scopeFactory,
            ILogger<CheckViolationSuspendedWorker> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("CheckViolationSuspendedWorker started");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await ProcessViolations();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Violation worker error");
                }

                // Chạy hàng ngày
                await Task.Delay(TimeSpan.FromDays(1), stoppingToken);
            }
        }

        private async Task ProcessViolations()
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();
            var trustSafetyService = scope.ServiceProvider.GetRequiredService<ISellerTrustSafetyService>();

            // 1. Immediate Suspension (Prohibited, Fake, Fraud)
            var immediateReasons = new[] { ReportReason.ProhibitedItem, ReportReason.FakeProduct, ReportReason.FraudOrScam };
            
            var seriousViolations = await db.ProductReports
                .Include(r => r.Product)
                    .ThenInclude(p => p.Store)
                        .ThenInclude(s => s.User)
                .Where(r => r.Status == ReportStatus.Approved && immediateReasons.Contains(r.Reason))
                .Where(r => r.Product.Store.User.Status != UserStatus.Suspended)
                .ToListAsync();

            foreach (var report in seriousViolations)
            {
                var user = report.Product.Store.User;
                await trustSafetyService.SuspendUserAsync(user.Id, $"vi phạm nghiêm trọng: {report.Reason}");
            }

            // 2. Escalated Suspension (Restricted users with WrongCategory or MisleadingInfo)
            var escalatedReasons = new[] { ReportReason.WrongCategory, ReportReason.MisleadingInformation };
            
            var escalatedViolations = await db.ProductReports
                .Include(r => r.Product)
                    .ThenInclude(p => p.Store)
                        .ThenInclude(s => s.User)
                .Where(r => r.Status == ReportStatus.Approved && escalatedReasons.Contains(r.Reason))
                .Where(r => r.Product.Store.User.Status == UserStatus.Restricted)
                .ToListAsync();

            foreach (var report in escalatedViolations)
            {
                var user = report.Product.Store.User;
                await trustSafetyService.SuspendUserAsync(user.Id, $"tiếp tục vi phạm ({report.Reason}) khi đang trong trạng thái hạn chế (Restricted)");
            }

            await db.SaveChangesAsync();
        }
    }
}
