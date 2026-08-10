using EbayClone.Model;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Background
{
    public class ProductModerationWorker : BackgroundService
    {
        private readonly ProductModerationQueue _queue;
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<ProductModerationWorker> _logger;

        public ProductModerationWorker(
            ProductModerationQueue queue,
            IServiceProvider serviceProvider,
            ILogger<ProductModerationWorker> logger)
        {
            _queue = queue;
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Product Moderation Background Worker is starting.");

            await foreach (var productId in _queue.ReadAllAsync(stoppingToken))
            {
                try
                {
                    await ProcessProductReviewAsync(productId, stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred processing product {ProductId}.", productId);
                }
            }
        }

        private async Task ProcessProductReviewAsync(int productId, CancellationToken stoppingToken)
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();

            var product = await dbContext.Products
                .FirstOrDefaultAsync(p => p.Id == productId, stoppingToken);

            if (product == null)
            {
                _logger.LogWarning("Product {ProductId} not found in database for moderation.", productId);
                return;
            }

            _logger.LogInformation("Starting background review for Product {ProductId}", productId);
            
            // Giả lập delay quét ảnh AI tốn thời gian
            await Task.Delay(2000, stoppingToken);
            
            var variants = await dbContext.ProductVariants.Where(v => v.ProductId == productId).ToListAsync(stoppingToken);

            var review = ProductModerationService.Review(product, variants);

            product.ApprovalStatus = review.Status;
            product.RejectReason = review.Reason;
            product.IsVisible = (review.Status == 1);

            await dbContext.SaveChangesAsync(stoppingToken);

            _logger.LogInformation("Finished array for Product {ProductId}. Result: {Status}", productId, review.Status);
        }
    }
}
