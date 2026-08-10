using System.Threading.Channels;
using EbayClone.Services.Interface;
using RabbitMQ.Client;
using Microsoft.Extensions.Configuration;
using CommonModels;
using System.Text.Json;
using System.Text;

namespace EbayClone.Services.Background
{
    public class EmailQueue : IDisposable
    {
        private readonly IConnectionFactory _factory;
        private const string QueueName = "email-priority-queue";
        private readonly ILogger<EmailQueue> _logger;
        
        private IConnection? _connection;
        private IChannel? _channel;
        private readonly SemaphoreSlim _connectionLock = new(1, 1);

        public EmailQueue(IConfiguration config, ILogger<EmailQueue> logger)
        {
            _logger = logger;
            var rmqSection = config.GetSection("RabbitMQ");
            _factory = new ConnectionFactory
            {
                HostName = rmqSection["HostName"] ?? "localhost",
                Port = int.TryParse(rmqSection["Port"], out int p) ? p : 5672,
                UserName = rmqSection["UserName"] ?? "guest",
                Password = rmqSection["Password"] ?? "guest",
                VirtualHost = rmqSection["VirtualHost"] ?? "/",
                AutomaticRecoveryEnabled = true // Tự động kết nối lại nếu rớt mạng
            };
        }

        private async ValueTask<IChannel> GetChannelAsync(CancellationToken ct)
        {
            if (_channel is { IsOpen: true }) return _channel;

            await _connectionLock.WaitAsync(ct);
            try
            {
                if (_channel is { IsOpen: true }) return _channel;

                if (_connection == null || !_connection.IsOpen)
                {
                    _logger.LogInformation("Opening persistent connection to RabbitMQ...");
                    _connection = await _factory.CreateConnectionAsync(ct);
                }

                _channel = await _connection.CreateChannelAsync(cancellationToken: ct);
                
                // Khai báo Queue (durable = true, priority = 10)
                var args = new Dictionary<string, object> { { "x-max-priority", 10 } };
                await _channel.QueueDeclareAsync(queue: QueueName, durable: true, exclusive: false, autoDelete: false, arguments: args, cancellationToken: ct);
                
                return _channel;
            }
            finally
            {
                _connectionLock.Release();
            }
        }

        public async ValueTask QueueEmailAsync(BulkEmailJobMessage message, int priority = 0, CancellationToken cancellationToken = default)
        {
            try
            {
                var channel = await GetChannelAsync(cancellationToken);

                var json = JsonSerializer.Serialize(message);
                var body = Encoding.UTF8.GetBytes(json);

                var props = new BasicProperties { Priority = (byte)priority, DeliveryMode = DeliveryModes.Persistent };

                await channel.BasicPublishAsync(exchange: string.Empty, routingKey: QueueName, mandatory: false, basicProperties: props, body: body, cancellationToken: cancellationToken);
                _logger.LogInformation("Email queued (Fast) for {To}", message.ToEmail);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to queue email to RabbitMQ");
                throw;
            }
        }

        public async ValueTask QueueBulkEmailAsync(IEnumerable<BulkEmailJobMessage> messages, int priority = 0, CancellationToken cancellationToken = default)
        {
            try
            {
                var channel = await GetChannelAsync(cancellationToken);
                
                foreach (var message in messages)
                {
                    var json = JsonSerializer.Serialize(message);
                    var body = Encoding.UTF8.GetBytes(json);
                    var props = new BasicProperties { Priority = (byte)priority, DeliveryMode = DeliveryModes.Persistent };
                    
                    await channel.BasicPublishAsync(exchange: string.Empty, routingKey: QueueName, mandatory: false, basicProperties: props, body: body, cancellationToken: cancellationToken);
                }
                _logger.LogInformation("Bulk emails ({Count}) queued (Fast).", messages.Count());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to bulk queue emails to RabbitMQ");
                throw;
            }
        }

        public void Dispose()
        {
            _channel?.Dispose();
            _connection?.Dispose();
            _connectionLock.Dispose();
        }
    }
}
