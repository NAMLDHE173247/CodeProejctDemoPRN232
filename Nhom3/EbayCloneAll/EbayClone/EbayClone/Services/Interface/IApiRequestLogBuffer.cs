using EbayClone.Models;
using System.Threading.Channels;

namespace EbayClone.Services.Interface
{
    public interface IApiRequestLogBuffer
    {
        ChannelReader<ApiRequestTelemetryItem> Reader { get; }

        bool TryQueue(ApiRequestTelemetryItem item);
    }
}
