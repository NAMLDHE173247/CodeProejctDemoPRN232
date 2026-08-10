using System;
using System.Threading;
using System.Threading.Tasks;
using EbayClone.Services.Interface;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EbayClone.Worker
{
    public class AccountAutoApprovalWorker : BackgroundService
    {
        private readonly ILogger<AccountAutoApprovalWorker> _logger;
        private readonly IServiceProvider _serviceProvider;
        private readonly TimeSpan _interval = TimeSpan.FromMinutes(1);

        public AccountAutoApprovalWorker(ILogger<AccountAutoApprovalWorker> logger, IServiceProvider serviceProvider)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Account Auto-Approval Worker is starting.");

            using var timer = new PeriodicTimer(_interval);

            while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    _logger.LogInformation("🔍 Scanning for eligible accounts for auto-approval...");
                    using var scope = _serviceProvider.CreateScope();
                    var service = scope.ServiceProvider.GetRequiredService<IAccountApprovalService>();
                    await service.AutoApproveEligibleAccountsAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred while auto-approving accounts.");
                }
            }
        }
    }
}
