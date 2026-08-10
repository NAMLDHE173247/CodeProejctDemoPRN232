using EbayClone.Services.Interface;
using EbayClone.CustomException;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Collections.Generic;
using System.Net;
using System.Linq;
using System.Net.Mail;
using System.Threading.Tasks;
using CommonModels;
using RabbitMQ.Client;
using System.Text;
using System.Text.Json;

namespace EbayClone.Services.Imp
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _config;
        private readonly ILogger<EmailService> _logger;
        private const string ExchangeName = "email-priority-exchange";
        private const string QueueName = "email-priority-queue";
        private IConnection? _connection;
        private IChannel? _channel;
        private readonly ConnectionFactory _factory;
        private readonly SemaphoreSlim _connectionLock = new SemaphoreSlim(1, 1);

        public EmailService(IConfiguration config, ILogger<EmailService> logger)
        {
            _config = config;
            _logger = logger;

            var rmqSection = _config.GetSection("RabbitMQ");
            _factory = new ConnectionFactory
            {
                HostName = rmqSection["HostName"] ?? "localhost",
                Port = int.TryParse(rmqSection["Port"], out int p) ? p : 5672,
                UserName = rmqSection["UserName"] ?? "guest",
                Password = rmqSection["Password"] ?? "guest",
                VirtualHost = rmqSection["VirtualHost"] ?? "/"
            };
        }

        public async Task InitIfNeededAsync()
        {
            if (_channel != null) return;

            await _connectionLock.WaitAsync();
            try
            {
                if (_channel != null) return;

                _connection = await _factory.CreateConnectionAsync();
                _channel = await _connection.CreateChannelAsync();
                await _channel.ExchangeDeclareAsync(ExchangeName, ExchangeType.Direct);
                var args = new Dictionary<string, object> { { "x-max-priority", 10 } };
                await _channel.QueueDeclareAsync(QueueName, durable: true, exclusive: false, autoDelete: false, arguments: args);
                await _channel.QueueBindAsync(QueueName, ExchangeName, "email-route");
            }
            finally
            {
                _connectionLock.Release();
            }
        }
        public async Task PublishEmail(SendEmailRequest request)
        {
            await InitIfNeededAsync();
            var json = JsonSerializer.Serialize(request);
            var body = Encoding.UTF8.GetBytes(json);
            var properties = new BasicProperties
            {
                Persistent = true,
                Priority = (byte)request.Priority,
            };
            await _channel.BasicPublishAsync(
                exchange: ExchangeName,
                routingKey: "email-route",
                mandatory: false,
                basicProperties: properties,
                body: body
            );
        }
        public async ValueTask DisposeAsync()
        {
            if (_channel != null) await _channel.CloseAsync();
            if (_connection != null) await _connection.CloseAsync();
        }
        //public async Task SendAsync(string toEmail, string subject, string body)
        private (string Host, int Port, string FromEmail, string FromName, string Username, string Password, bool EnableSsl) GetSmtpConfig()
        {
            var smtpSection = _config.GetSection("Smtp");
            return (
                smtpSection["Host"],
                int.Parse(smtpSection["Port"] ?? "587"),
                smtpSection["FromEmail"],
                smtpSection["FromName"] ?? "EbayClone",
                smtpSection["Username"],
                smtpSection["Password"],
                bool.Parse(smtpSection["EnableSsl"] ?? "true")
            );
        }

        public async Task SendAsync(string toEmail, string subject, string body)
        {
            var conf = GetSmtpConfig();
            using var client = new SmtpClient(conf.Host, conf.Port)
            {
                Credentials = new NetworkCredential(conf.Username, conf.Password),
                EnableSsl = conf.EnableSsl
            };

            using var mailMessage = new MailMessage
            {
                From = new MailAddress(conf.FromEmail, conf.FromName),
                Subject = subject,
                Body = body,
                IsBodyHtml = true
            };
            mailMessage.To.Add(toEmail);

            try
            {
                await client.SendMailAsync(mailMessage);
                _logger.LogInformation($"[EmailService] Email sent to {toEmail} | Subject: {subject}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"[EmailService] Error sending to {toEmail}");
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 500, $"Lỗi gửi mail: {ex.Message}");
            }
        }

        public async Task SendBulkAsync(List<string> toEmails, string subject, string body)
        {
            var conf = GetSmtpConfig();
            int batchSize = 50;
            var batches = toEmails.Chunk(batchSize).ToList();

            var parallelOptions = new ParallelOptions { MaxDegreeOfParallelism = 3 };

            try
            {
                await Parallel.ForEachAsync(batches, parallelOptions, async (batch, cancellationToken) =>
                {
                    using var client = new SmtpClient(conf.Host, conf.Port)
                    {
                        Credentials = new NetworkCredential(conf.Username, conf.Password),
                        EnableSsl = conf.EnableSsl
                    };

                    using var mailMessage = new MailMessage
                    {
                        From = new MailAddress(conf.FromEmail, conf.FromName),
                        Subject = subject,
                        Body = body,
                        IsBodyHtml = true
                    };

                    mailMessage.To.Add(conf.FromEmail); // Require at least one To address
                    foreach (var email in batch)
                        mailMessage.Bcc.Add(email);

                    await client.SendMailAsync(mailMessage, cancellationToken);
                });

                _logger.LogInformation($"[EmailService] Bulk BCC email sent to {toEmails.Count} recipients.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[EmailService] Bulk BCC email failed");
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 500, $"Gửi email hàng loạt (BCC) thất bại: {ex.Message}");
            }
        }

        public async Task SendBulkPersonalizedAsync(List<MailMessageDto> messages)
        {
            var conf = GetSmtpConfig();
            // Đối với mail cá nhân hóa, ta cũng dùng Parallel nhưng với song song từng message
            var parallelOptions = new ParallelOptions { MaxDegreeOfParallelism = 5 };

            try
            {
                await Parallel.ForEachAsync(messages, parallelOptions, async (msg, cancellationToken) =>
                {
                    using var client = new SmtpClient(conf.Host, conf.Port)
                    {
                        Credentials = new NetworkCredential(conf.Username, conf.Password),
                        EnableSsl = conf.EnableSsl
                    };

                    using var mailMessage = new MailMessage
                    {
                        From = new MailAddress(conf.FromEmail, conf.FromName),
                        Subject = msg.Subject,
                        Body = msg.Body,
                        IsBodyHtml = true
                    };

                    mailMessage.To.Add(msg.To);
                    await client.SendMailAsync(mailMessage, cancellationToken);
                });

                _logger.LogInformation($"[EmailService] Optimized personalized bulk emails sent to {messages.Count} recipients.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[EmailService] Personalized bulk email failed");
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 500, $"Gửi email cá nhân hóa hàng loạt thất bại: {ex.Message}");
            }
        }

      
    }
}
