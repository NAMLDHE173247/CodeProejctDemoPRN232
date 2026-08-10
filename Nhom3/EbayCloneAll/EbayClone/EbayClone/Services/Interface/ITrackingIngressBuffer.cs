using EbayClone.Models;

namespace EbayClone.Services.Interface
{
    public interface ITrackingIngressBuffer
    {
        ValueTask<bool> TryQueueAsync(TrackingLog log, CancellationToken cancellationToken = default);
    }
}