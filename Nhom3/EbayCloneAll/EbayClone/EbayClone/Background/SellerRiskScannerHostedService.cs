using EbayClone.Services.Interface;

namespace EbayClone.Services.Background
{
    public class SellerRiskScannerHostedService : BackgroundService
    {
        private readonly IServiceProvider _sp;

        public SellerRiskScannerHostedService(IServiceProvider sp)
        {
            _sp = sp;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            // chạy mỗi 6 giờ
            while (!stoppingToken.IsCancellationRequested)
            {
                using var scope = _sp.CreateScope();
                var svc = scope.ServiceProvider.GetRequiredService<ISellerTrustSafetyService>();

                try
                {
                    await svc.RunAutoScanAsync(windowDays: 30);
                }
                catch
                {
                    // bạn log tùy ý
                }

                await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
            }
        }
    }
}