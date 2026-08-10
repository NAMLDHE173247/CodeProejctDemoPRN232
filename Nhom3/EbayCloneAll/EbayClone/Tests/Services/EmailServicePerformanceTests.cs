using EbayClone.Services.Imp;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;
using System.Diagnostics;
using Xunit;
using Xunit.Abstractions;

namespace Tests.Services
{
    public class EmailServicePerformanceTests
    {
        private readonly ITestOutputHelper _output;

        public EmailServicePerformanceTests(ITestOutputHelper output)
        {
            _output = output;
        }

        private EmailService GenerateEmailService()
        {
            var configMock = new Mock<IConfiguration>();
            var configSectionMock = new Mock<IConfigurationSection>();

            // Trỏ cấu hình test thẳng vào hòm thư ảo Papercut ở Localhost
            configSectionMock.Setup(s => s["Host"]).Returns("127.0.0.1");
            configSectionMock.Setup(s => s["Port"]).Returns("25");
            configSectionMock.Setup(s => s["FromEmail"]).Returns("admin@ebayclone.com");
            configSectionMock.Setup(s => s["FromName"]).Returns("Performance Bot");
            configSectionMock.Setup(s => s["Username"]).Returns("");
            configSectionMock.Setup(s => s["Password"]).Returns("");
            configSectionMock.Setup(s => s["EnableSsl"]).Returns("false");

            configMock.Setup(c => c.GetSection("Smtp")).Returns(configSectionMock.Object);

            var loggerMock = new Mock<ILogger<EmailService>>();

            return new EmailService(configMock.Object, loggerMock.Object);
        }

        // // [Fact]
        public async Task SendBulkEmail_5000Recipients_MeasurePerformance()
        {
            // Arrange
            var emailService = GenerateEmailService();
            var testEmails = new List<string>();
            int totalEmails = 5000;

            for (int i = 0; i < totalEmails; i++)
            {
                testEmails.Add($"user{i}@testdomain.com");
            }
            string subject = $"[Performance Test] eBay Clone Bulk Mail - {DateTime.Now}";
            string body = "<h1>Thử nghiệm hệ thống Mail</h1><p>Đây là bài test đo hiệu năng.</p>";

            // Act
            _output.WriteLine($"Đang khởi chạy gửi {totalEmails} email đồng loạt...");
            var stopwatch = Stopwatch.StartNew();

            await emailService.SendBulkAsync(testEmails, subject, body);

            stopwatch.Stop();

            // Assert
            long timeTakenInMs = stopwatch.ElapsedMilliseconds;
            double timeTakenInSeconds = stopwatch.Elapsed.TotalSeconds;

            _output.WriteLine($"[KẾT QUẢ ĐO LƯỜNG] Gửi thành công {totalEmails} email.");
            _output.WriteLine($"[THỜI GIAN ĐỘ TRỄ] {timeTakenInMs} ms (tương đương {timeTakenInSeconds} giây).");

            // Kiểm tra thời gian nếu quá 10 giây in ra lỗi
            Assert.True(timeTakenInSeconds < 10, $"Performance test failed! It took too long: {timeTakenInSeconds}s");
        }
    }
}
