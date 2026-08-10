using EbayClone.Enums;
using EbayClone.Model;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EbayClone.Worker
{
    public class RevenueReleaseWorker : BackgroundService
    {
        private readonly ILogger<RevenueReleaseWorker> _logger;
        private readonly IServiceProvider _serviceProvider;
        private readonly TimeSpan _checkInterval = TimeSpan.FromHours(6);

        public RevenueReleaseWorker(ILogger<RevenueReleaseWorker> logger, IServiceProvider serviceProvider)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Revenue Release Worker is starting.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await ReleaseRevenueAsync(stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred while releasing revenue.");
                }
                await Task.Delay(_checkInterval, stoppingToken);
            }
        }

        private async Task ReleaseRevenueAsync(CancellationToken stoppingToken)
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();

            // Find orders that are Completed, not yet released, and have a CompletedDate
            var pendingOrders = await dbContext.Orders
                .Include(o => o.Seller)
                .Where(o => o.Status == (int)OrderStatus.Completed && !o.IsRelease && o.CompletedDate != null)
                .ToListAsync(stoppingToken);

            foreach (var order in pendingOrders)
            {
                var store = await dbContext.Stores.FirstOrDefaultAsync(s => s.UserId == order.SellerId, stoppingToken);
                if (store == null) continue;

                bool shouldRelease = false;
                DateTime now = DateTime.Now;

                if (store.IsAboveStandard && !store.IsTopRated)
                {
                    // Release 1-2 days after CompletedDate
                    if (order.CompletedDate <= now.AddDays(-1))
                    {
                        shouldRelease = true;
                    }
                }
                else if(!store.IsTopRated && !store.IsAboveStandard)
                {
                    // Standard sellers: Default release after 7 days (as a placeholder for "longer period")
                    if (order.CompletedDate <= now.AddDays(-7) && order.CompletedDate >= now.AddDays(-21))
                    {
                        shouldRelease = true;
                    }
                }

                if (shouldRelease)
                {
                    decimal commissionRate = order.CommissionFee ?? 0.05m;
                    decimal releaseAmount = order.Total - (commissionRate * order.Total);
                    store.Revenue += releaseAmount;
                    order.IsRelease = true;
                    order.ReleasedDate = now;

                    _logger.LogInformation($"[RevenueRelease] Releasing {releaseAmount} to Store {store.Name} for Order #{order.Id}");
                }
            }

            await dbContext.SaveChangesAsync(stoppingToken);
        }
    }
}
