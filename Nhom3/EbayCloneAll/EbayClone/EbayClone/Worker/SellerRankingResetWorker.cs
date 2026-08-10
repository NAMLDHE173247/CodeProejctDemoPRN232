using System;
using System.Threading;
using System.Threading.Tasks;
using EbayClone.Services.Interface;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EbayClone.Worker
{
    public class SellerRankingResetWorker : BackgroundService
    {
        private readonly ILogger<SellerRankingResetWorker> _logger;
        private readonly IServiceProvider _serviceProvider;

        public SellerRankingResetWorker(ILogger<SellerRankingResetWorker> logger, IServiceProvider serviceProvider)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Seller Ranking Reset Worker is starting.");

            while (!stoppingToken.IsCancellationRequested)
            {
                var now = DateTime.Now;
                // Target: Day 20 of current month at 00:00:00
                var nextRun = new DateTime(now.Year, now.Month, 20, 0, 0, 0);

                // If today is already the 20th and it's past midnight, OR it's later than the 20th, schedule for next month
                if (now >= nextRun)
                {
                    nextRun = nextRun.AddMonths(1);
                }

                var delay = nextRun - now;
                _logger.LogInformation("Next ranking reset scheduled for {NextRun} (in {DelayDays} days)", nextRun, delay.TotalDays);

                try
                {
                    // Delay until the target date or cancellation
                    await Task.Delay(delay, stoppingToken);

                    // Perform the ranking update
                    _logger.LogInformation("Executing monthly seller ranking reset...");
                    await ExecuteRankingUpdateAsync();
                }
                catch (OperationCanceledException)
                {
                    // Graceful shutdown
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred during seller ranking reset.");
                    // In case of error, wait a bit before retrying to avoid tight loops
                    await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
                }
            }

            _logger.LogInformation("Seller Ranking Reset Worker is stopping.");
        }

        private async Task ExecuteRankingUpdateAsync()
        {
            using var scope = _serviceProvider.CreateScope();
            var rankingService = scope.ServiceProvider.GetRequiredService<ISellerRankingService>();
            
            try
            {
                await rankingService.UpdateSellerRankings();
                _logger.LogInformation("Successfully updated seller rankings.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to update seller rankings in worker.");
                throw; // Re-throw to be caught in ExecuteAsync for logging and retry logic
            }
        }
    }
}
