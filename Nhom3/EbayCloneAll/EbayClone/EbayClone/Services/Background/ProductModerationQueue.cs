using System.Threading.Channels;

namespace EbayClone.Services.Background
{
    public class ProductModerationQueue
    {
        private readonly Channel<int> _queue;

        public ProductModerationQueue()
        {
            // Bounded channel to prevent unbounded memory growth if the queue gets backed up
            var options = new BoundedChannelOptions(1000)
            {
                FullMode = BoundedChannelFullMode.Wait
            };
            _queue = Channel.CreateBounded<int>(options);
        }

        public async ValueTask QueueProductForModerationAsync(int productId, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(productId);
            await _queue.Writer.WriteAsync(productId, cancellationToken);
        }

        public IAsyncEnumerable<int> ReadAllAsync(CancellationToken cancellationToken)
        {
            return _queue.Reader.ReadAllAsync(cancellationToken);
        }
    }
}
