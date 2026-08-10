using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using EbayClone.Hub;
using EbayClone.Model;
using EbayClone.Queue;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace EbayClone.Worker
{
    public class NotificationQueueWorker : BackgroundService
    {
        private readonly NotificationChannelQueue _queue;
        private readonly IHubContext<NotificationHub> _hubContext;
        private readonly ILogger<NotificationQueueWorker> _logger;
        private readonly IServiceProvider _serviceProvider;

        public NotificationQueueWorker(
            NotificationChannelQueue queue,
            IHubContext<NotificationHub> hubContext,
            ILogger<NotificationQueueWorker> logger,
            IServiceProvider serviceProvider)
        {
            _queue = queue;
            _hubContext = hubContext;
            _logger = logger;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("[NotificationWorker] Starting.");

            try
            {
                await foreach (var message in _queue.ReadAllAsync(stoppingToken))
                {
                    var userCount = message.TargetUserIds?.Count ?? 0;
                    _logger.LogInformation($"[NotificationWorker] Processing for {userCount} user(s).");

                    if (userCount > 0)
                    {
                        // BƯỚC 1: LƯU VÀO DATABASE để frontend có thể lấy về sau khi login
                        try
                        {
                            using var scope = _serviceProvider.CreateScope();
                            var dbContext = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();

                            foreach (var userId in message.TargetUserIds)
                            {
                                dbContext.Notifications.Add(new Notification
                                {
                                    UserId = userId,
                                    Title = message.Title,
                                    Content = message.Content,
                                    IsRead = false,
                                    CreatedAt = DateTime.Now
                                });
                            }

                            await dbContext.SaveChangesAsync(stoppingToken);
                            _logger.LogInformation($"[NotificationWorker] Saved {userCount} notification(s) to DB.");
                        }
                        catch (Exception dbEx)
                        {
                            _logger.LogError(dbEx, "[NotificationWorker] Failed to save notifications to DB.");
                        }

                        // BƯỚC 2: GỬI REALTIME QUA SIGNALR (cho những client đang kết nối)
                        var userGroups = message.TargetUserIds.Select(id => id.ToString()).ToList();

                        await _hubContext.Clients.Groups(userGroups)
                            .SendAsync("ReceiveNotification", new
                            {
                                message.Title,
                                message.Content,
                                Timestamp = DateTime.Now
                            }, stoppingToken);

                        _logger.LogInformation($"[NotificationWorker] Pushed SignalR notification to {userCount} group(s).");

                        // BƯỚC 3: LOG EMAIL (nếu cần)
                        if (message.SendEmail)
                        {
                            foreach (var userId in message.TargetUserIds)
                            {
                                _logger.LogInformation($"[NotificationWorker] (Email simulated) User {userId} - {message.Title}");
                            }
                        }
                    }
                }
            }
            catch (OperationCanceledException)
            {
                _logger.LogInformation("[NotificationWorker] Stopping gracefully.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[NotificationWorker] Unexpected error.");
            }
        }
    }
}
