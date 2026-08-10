using CommonModels;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using System.Net.Mail;
using System.Net;
using System.Text;
using System.Text.Json;
using EbayClone.Data;
using EbayClone.Model;
using Microsoft.EntityFrameworkCore;
using HandlebarsDotNet;

namespace SendEmailWorker
{
    public class Worker : BackgroundService
    {
        private readonly ILogger<Worker> _logger;
        private readonly IConfiguration _config;
        private readonly IServiceScopeFactory _scopeFactory;
        private IConnection? _connection;
        private IChannel? _channel;
        private const string QueueName = "email-priority-queue";

        public Worker(ILogger<Worker> logger, IConfiguration config, IServiceScopeFactory scopeFactory)
        {
            _logger = logger;
            _config = config;
            _scopeFactory = scopeFactory;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var rmqSection = _config.GetSection("RabbitMQ");
            var factory = new ConnectionFactory
            {
                HostName = rmqSection["HostName"] ?? "localhost",
                Port = int.TryParse(rmqSection["Port"], out int p) ? p : 5672,
                UserName = rmqSection["UserName"] ?? "guest",
                Password = rmqSection["Password"] ?? "guest",
                VirtualHost = rmqSection["VirtualHost"] ?? "/"
            };

            // Retry loop for connection (helps if RabbitMQ container starts after the worker)
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    _logger.LogInformation("Worker: Đang kết nối tới RabbitMQ...");
                    _connection = await factory.CreateConnectionAsync(stoppingToken);
                    _channel = await _connection.CreateChannelAsync(cancellationToken: stoppingToken);
                    break; // Connected!
                }
                catch (Exception ex)
                {
                    _logger.LogWarning("Worker: Chưa thể kết nối RabbitMQ, thử lại sau 5s... ({Error})", ex.Message);
                    await Task.Delay(5000, stoppingToken);
                }
            }

            if (stoppingToken.IsCancellationRequested) return;

            // 2. Khai báo Queue (phải trùng khớp với Publisher)
            var args = new Dictionary<string, object> { { "x-max-priority", 10 } };
            await _channel!.QueueDeclareAsync(
                queue: QueueName,
                durable: true,
                exclusive: false,
                autoDelete: false,
                arguments: args,
                cancellationToken: stoppingToken);

            // 3. QoS: Tăng prefetchCount để có thể lấy nhiều tin nhắn cùng lúc và xử lý song song
            // Với EbayClone, việc xử lý song song giúp thông báo Đấu giá/Bình luận cực nhanh.
            await _channel.BasicQosAsync(prefetchSize: 0, prefetchCount: 10, global: false, stoppingToken);

            // 4. Sử dụng AsyncEventingBasicConsumer
            var consumer = new AsyncEventingBasicConsumer(_channel);

            consumer.ReceivedAsync += async (model, ea) =>
            {
                // Đẩy việc xử lý vào Task.Run để giải phóng vòng lặp Consumer, cho phép xử lý SONG SONG
                _ = Task.Run(async () =>
                {
                    try
                    {
                        var body = ea.Body.ToArray();
                        var message = Encoding.UTF8.GetString(body);
                        var emailJob = JsonSerializer.Deserialize<BulkEmailJobMessage>(message);

                        _logger.LogInformation("[Parallel] Đang xử lý Email cho: {To} (Priority: {P})",
                            emailJob?.ToEmail, ea.BasicProperties.Priority);

                        if (emailJob != null && !string.IsNullOrEmpty(emailJob.ToEmail))
                        {
                            using var scope = _scopeFactory.CreateScope();
                            var dbContext = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();

                            // 1. Lấy dữ liệu Template
                            string subject = emailJob.CustomSubject ?? "";
                            string bodyContent = emailJob.CustomBody ?? "";

                            if (emailJob.TemplateId.HasValue)
                            {
                                var tpl = await dbContext.EmailTemplates.FindAsync(emailJob.TemplateId.Value);
                                if (tpl != null) { subject = tpl.Subject; bodyContent = tpl.BodyContent; }
                            }
                            else if (!string.IsNullOrEmpty(emailJob.TemplateCode))
                            {
                                var tpl = await dbContext.EmailTemplates.FirstOrDefaultAsync(t => t.TemplateCode == emailJob.TemplateCode);
                                if (tpl != null) { subject = tpl.Subject; bodyContent = tpl.BodyContent; }
                            }

                            // 2. Chuẩn bị Context dữ liệu (Eager Loading)
                            object payloadObj = null;
                            string userNameForFallback = "Quý khách";
                            
                            if (!string.IsNullOrEmpty(emailJob.PayloadJson))
                            {
                                try { payloadObj = JsonSerializer.Deserialize<object>(emailJob.PayloadJson); } catch { }
                            }
                            else if (emailJob.TargetUserId.HasValue)
                            {
                                var userFull = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == emailJob.TargetUserId.Value);
                                userNameForFallback = userFull?.Name ?? "Quý khách";
                                payloadObj = new { 
                                    User = userFull,
                                    SystemInfo = new { AppName = "Ebay Clone", CurrentTime = DateTime.Now.ToString("dd/MM/yyyy HH:mm") },
                                    user_name = userNameForFallback,
                                    system_name = "Ebay Clone"
                                };
                            }

                            // 3. Compile Handlebars
                            var subjectTemplate = Handlebars.Compile(subject);
                            var bodyTemplate = Handlebars.Compile(bodyContent);
                            string pSubject = subjectTemplate(payloadObj ?? new { });
                            string pBody = bodyTemplate(payloadObj ?? new { });

                            // 4. Gửi Mail
                            await SendAsync(emailJob.ToEmail, pSubject, pBody);
                        }

                        // Ack ngay trên channel (RabbitMQ Client 7.x thread-safe for basic operations)
                        await _channel.BasicAckAsync(ea.DeliveryTag, multiple: false);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Lỗi xử lý mail song song. Đang đẩy lại vào Queue...");
                        await _channel.BasicNackAsync(ea.DeliveryTag, multiple: false, requeue: true);
                    }
                }, stoppingToken);

                await Task.CompletedTask;
            };

            // 5. Bắt đầu tiêu thụ tin nhắn
            await _channel.BasicConsumeAsync(queue: QueueName, autoAck: false, consumer: consumer, cancellationToken: stoppingToken);

            // Giữ Worker sống cho đến khi có lệnh dừng
            await Task.Delay(Timeout.Infinite, stoppingToken);
        }
        public async Task SendAsync(string toEmail, string subject, string body)
        {
            var smtpSection = _config.GetSection("Smtp");

            var host = smtpSection["Host"] ?? "smtp.gmail.com";
            var port = int.TryParse(smtpSection["Port"], out int p) ? p : 587;
            var fromEmail = smtpSection["FromEmail"] ?? "no-reply@domain.com";
            var fromName = smtpSection["FromName"] ?? "EbayClone";
            var username = smtpSection["Username"] ?? "";
            var password = smtpSection["Password"] ?? "";
            var enableSsl = bool.TryParse(smtpSection["EnableSsl"], out bool ssl) ? ssl : true;

            using var client = new SmtpClient(host, port)
            {
                Credentials = new NetworkCredential(username, password),
                EnableSsl = enableSsl
            };

            var mailMessage = new MailMessage
            {
                From = new MailAddress(fromEmail, fromName),
                Subject = subject,
                Body = body,
                IsBodyHtml = true
            };

            // NẾU LÀ MAIL TEST 1000 NGƯỜI THÌ BỎ QUA GMAIL ĐỂ KHÔNG BỊ KHÓA TÀI KHOẢN
            if (toEmail.EndsWith("@example.com"))
            {
                await Task.Delay(15); // Giả lập độ trễ mạng cực nhanh để quan sát tốc độ worker
                _logger.LogInformation($"[MOCK SPEED TEST] Đã xử lý và gửi (giả lập) tới {toEmail} | Subject: {subject}");
            }
            else
            {
                mailMessage.To.Add(toEmail);
                await client.SendMailAsync(mailMessage);
                _logger.LogInformation($"[EmailService] Đã gửi thành công qua Gmail tới {toEmail} | Subject: {subject}");
            }
        }

        public override async Task StopAsync(CancellationToken cancellationToken)
        {
            if (_channel != null) await _channel.CloseAsync(cancellationToken);
            if (_connection != null) await _connection.CloseAsync(cancellationToken);
            await base.StopAsync(cancellationToken);
        }
    }
}
