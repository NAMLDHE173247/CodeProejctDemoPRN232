using EbayClone.Models;
using EbayClone.Options;
using EbayClone.Services.Interface;
using Microsoft.Extensions.Options;
using System.Threading.Channels;

namespace EbayClone.Services.Imp
{
    public class ApiRequestLogBuffer : IApiRequestLogBuffer
    {
        private readonly Channel<ApiRequestTelemetryItem> _channel;

        public ApiRequestLogBuffer(IOptions<ApiRequestLoggingOptions> options)
        {
            var loggingOptions = options.Value;

            _channel = Channel.CreateBounded<ApiRequestTelemetryItem>(new BoundedChannelOptions(loggingOptions.BufferCapacity)
            {
                FullMode = BoundedChannelFullMode.Wait,
                SingleReader = true,
                SingleWriter = false
            });
        }

        public ChannelReader<ApiRequestTelemetryItem> Reader => _channel.Reader;

        public bool TryQueue(ApiRequestTelemetryItem item)
            => _channel.Writer.TryWrite(item);
    }
}
