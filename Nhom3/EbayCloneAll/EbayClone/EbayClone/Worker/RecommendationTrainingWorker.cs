namespace EbayClone.Worker
{
    public class RecommendationTrainingWorker : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;

        public RecommendationTrainingWorker(IServiceScopeFactory scopeFactory)
        {
            _scopeFactory = scopeFactory;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                using var scope = _scopeFactory.CreateScope();

                var trainer = scope.ServiceProvider
                    .GetRequiredService<RecommendationTrainer>();

                await Task.Run(() => trainer.Train(), stoppingToken);

                await Task.Delay(TimeSpan.FromHours(6), stoppingToken);
            }
        }
    }
}
