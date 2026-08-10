using EbayClone.dto.common;
using System.Threading.Channels;
using System.Threading;
using System.Threading.Tasks;
using System;
using System.Collections.Generic;

namespace EbayClone.Queue
{
    public class NotificationChannelQueue
    {
        private readonly Channel<NotificationMessage> _queue;

        public NotificationChannelQueue()
        {
            var options = new BoundedChannelOptions(1000)
            {
                FullMode = BoundedChannelFullMode.Wait
            };
            _queue = Channel.CreateBounded<NotificationMessage>(options);
        }

        public async Task QueueNotificationAsync(NotificationMessage message, CancellationToken cancellationToken = default)
        {
            ArgumentNullException.ThrowIfNull(message);
            await _queue.Writer.WriteAsync(message, cancellationToken);
        }

        public IAsyncEnumerable<NotificationMessage> ReadAllAsync(CancellationToken cancellationToken = default)
        {
            return _queue.Reader.ReadAllAsync(cancellationToken);
        }
    }
}
