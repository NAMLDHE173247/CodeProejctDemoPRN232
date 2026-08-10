using EbayClone.Hub;
using EbayClone.Mapper;
using EbayClone.Model;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EbayClone.Worker
{
    public class DisputeDeadlineWorker : BackgroundService
    {
        private readonly ILogger<DisputeDeadlineWorker> _logger;
        private readonly IServiceProvider _serviceProvider;
        private readonly IHubContext<DisputeHub> _hubContext;
        private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(15);

        public DisputeDeadlineWorker(
            ILogger<DisputeDeadlineWorker> logger,
            IServiceProvider serviceProvider,
            IHubContext<DisputeHub> hubContext)
        {
            _logger = logger;
            _serviceProvider = serviceProvider;
            _hubContext = hubContext;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Dispute Deadline Worker is starting.");

            using var timer = new PeriodicTimer(_checkInterval);

            while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await ProcessExpiredSellerTrackingDeadlinesAsync(stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred while escalating expired disputes.");
                }
            }
        }

        private async Task ProcessExpiredSellerTrackingDeadlinesAsync(CancellationToken stoppingToken)
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();

            var expiredDisputes = await dbContext.Disputes
                .Include(d => d.RaisedBy)
                .Include(d => d.Order)
                    .ThenInclude(o => o.Buyer)
                .Include(d => d.Order)
                    .ThenInclude(o => o.Seller)
                .Where(d => d.Status == "AwaitingSellerTracking"
                    && !d.EscalatedToAdmin
                    && d.SellerResponseDeadline.HasValue
                    && d.SellerResponseDeadline.Value <= DateTime.Now)
                .ToListAsync(stoppingToken);

            if (!expiredDisputes.Any())
                return;

            foreach (var dispute in expiredDisputes)
            {
                dispute.EscalatedToAdmin = true;
                dispute.Status = "EscalatedToAdmin";
            }

            await dbContext.SaveChangesAsync(stoppingToken);

            foreach (var dispute in expiredDisputes)
            {
                var evidences = await dbContext.DisputeEvidences
                    .Include(e => e.UploadedBy)
                    .Where(e => e.DisputeId == dispute.Id)
                    .ToListAsync(stoppingToken);

                var detail = DisputeMapper.ToDetailDto(dispute, evidences);

                await _hubContext.Clients.Group(dispute.Id.ToString())
                    .SendAsync("ReceiveDisputeUpdated", detail, stoppingToken);

                if (dispute.Order != null)
                {
                    await _hubContext.Clients.Group(DisputeHub.GetOrderGroupName(dispute.Order.Id))
                        .SendAsync("ReceiveDisputeListChanged", new
                        {
                            detail.Id,
                            detail.OrderId,
                            detail.Status,
                            detail.DisputeType,
                            detail.CreateAt
                        }, stoppingToken);

                    var userGroups = new[]
                    {
                        DisputeHub.GetUserGroupName(dispute.Order.BuyerId),
                        DisputeHub.GetUserGroupName(dispute.Order.SellerId)
                    };

                    await _hubContext.Clients.Groups(userGroups)
                        .SendAsync("ReceiveDisputeUpdated", detail, stoppingToken);

                    await _hubContext.Clients.Groups(userGroups)
                        .SendAsync("ReceiveDisputeListChanged", new
                        {
                            detail.Id,
                            detail.OrderId,
                            detail.Status,
                            detail.DisputeType,
                            detail.CreateAt
                        }, stoppingToken);
                }

                _logger.LogInformation(
                    "Auto-escalated dispute #{DisputeId} for order #{OrderId} because seller deadline expired.",
                    dispute.Id,
                    dispute.OrderId);
            }
        }
    }
}
