using EbayClone.dto.ProductManagement.Response;
using EbayClone.Model;
using EbayClone.Services.Interface;
using EbayClone.Ulties;
using EFCore.BulkExtensions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Diagnostics;
using System.Net;
using CommonModels;
namespace EbayClone.Controllers.StressTessController
{
    [Route("api/stress")]
    [ApiController]
    public class StressTestController : ControllerBase
    {
        private readonly IProductService productService;
        private readonly SQLServerDBContext _db;
        private readonly IEmailService _emailService;
        public StressTestController(IProductService productService, SQLServerDBContext db, IEmailService emailService)
        {
            this.productService = productService;
            _db = db;   
            _emailService = emailService;
        }

        [HttpGet("whoami")]
        [AllowAnonymous]
        public IActionResult GetWorkerInfo()
        {
            var machineName = Environment.MachineName; // Tên Pod trong Kubernetes
            var hostEntry = Dns.GetHostEntry(machineName);
            var ipList = hostEntry.AddressList.Select(x => x.ToString()).ToList();

            return Ok(new
            {
                PodName = machineName,
                InternalIPs = ipList,
                ServerTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                Message = "Hello from Kubernetes Worker Node!"
            });
        }

        [HttpGet("optimizeredis")]
        public async Task<List<ProductResponseDto>> GetProducts3([FromQuery] string input, [FromQuery] int page)
        {
            return await productService.GetBySearchThroughRedisAsync(input, page);
        }
        [HttpGet("optimizedb")]
        public async Task<List<ProductResponseDto>> GetProducts([FromQuery] string input, [FromQuery] int page)
        {
            return await productService.GetBySearchAsync(input, page);
        }
        // Sửa lại hàm Default để chạy giống logic tách từ của Optimize
        [HttpGet("default")]
        public async Task<IActionResult> GetProducts2([FromQuery] string input, [FromQuery] int page = 1)
        {
            var searchTerms = Ulti<object>.Tokenize(input, ""); // Tách từ giống Optimize
            var query = _db.Products.AsNoTracking();

            if (searchTerms.Any())
            {
                foreach (var term in searchTerms)
                {
                    // Tìm sản phẩm mà Name hoặc Description bắt đầu bằng 'term'
                    query = query.Where(s => s.Name.Contains(term) || s.Description.Contains(term));
                }
            }

            var results = await query
                .OrderByDescending(s => s.Id) // Đảm bảo trùng cột Order với Optimize
                .Skip((page - 1) * 20)
                .Take(20)
                .ToListAsync();

            return Ok(results);
        }
        //[HttpPost("sync")]
        //public async Task<IActionResult> SyncSearchMap()
        //{
        //    // 1. Cấu hình
        //    int batchSize = 5000;
        //    int lastId = 0;
        //    int totalProcessed = 0;
        //    var stopwatch = Stopwatch.StartNew();

        //    try
        //    {
        //        // Tăng timeout cho DB nếu cần thiết vì xử lý 1 triệu bản ghi khá lâu
        //        _db.Database.SetCommandTimeout(TimeSpan.FromMinutes(10));

        //        while (true)
        //        {
        //            // 2. Lấy lô dữ liệu (Keyset Pagination)
        //            var products = await _db.Products
        //                .AsNoTracking()
        //                .Where(p => p.Id > lastId)
        //                .OrderBy(p => p.Id)
        //                .Take(batchSize)
        //                .Select(p => new { p.Id, p.Name, p.Description })
        //                .ToListAsync();

        //            if (products.Count == 0) break;

        //            var keywordEntries = new List<ProductSearchKeyword>();

        //            foreach (var p in products)
        //            {
        //                // 3. Tách từ bằng Utils (Chuyển sang không dấu, viết thường)
        //                var tokens = Ulti<object>.Tokenize(p.Name, p.Description);

        //                foreach (var token in tokens)
        //                {
        //                    keywordEntries.Add(new ProductSearchKeyword
        //                    {
        //                        Keyword = token,
        //                        ProductId = p.Id
        //                    });
        //                }
        //                lastId = p.Id;
        //            }

        //            // 4. Bulk Insert vào bảng phụ
        //            // Dùng InsertIfNotExists để tránh lỗi trùng Primary Key (Keyword + ProductId)
        //            await _db.BulkInsertAsync(keywordEntries, config => {
        //                config.BatchSize = 10000;
        //            });

        //            totalProcessed += products.Count;
        //            // Ghi log ra Console để bạn theo dõi tiến độ
        //            Console.WriteLine($"==> Đã đồng bộ {totalProcessed} sản phẩm. ID cuối: {lastId}");
        //        }

        //        stopwatch.Stop();
        //        return Ok(new
        //        {
        //            Message = "Đồng bộ hoàn tất!",
        //            TotalProducts = totalProcessed,
        //            TimeTakenMinutes = stopwatch.Elapsed.TotalMinutes
        //        });
        //    }
        //    catch (Exception ex)
        //    {
        //        return StatusCode(500, $"Lỗi: {ex.Message}");
        //    }
        //}
        [HttpPost("rabbit-email")]
        public async Task<IActionResult> SendBulkRabbitMQ([FromBody] BulkEmailRequest request)
        {
            if (request.ToEmails == null || request.ToEmails.Count == 0)
            {
                return BadRequest("Danh sách email không được để trống.");
            }

            var tasks = new List<Task>();
            foreach (var email in request.ToEmails)
            {
                var emailRequest = new SendEmailRequest(
                    ToEmail: email,
                    Subject: request.Subject,
                    Body: request.Body,
                    Priority: request.Priority
                );
                tasks.Add(_emailService.PublishEmail(emailRequest));
            }

            await Task.WhenAll(tasks);

            return Ok(new
            {
                Status = "Success",
                Message = $"Đã đẩy {request.ToEmails.Count} email vào hàng chờ xử lý.",
                Timestamp = System.DateTime.Now
            });
        }
        [HttpPost("rabbit-email-1000")]
        public async Task<IActionResult> Send1000EmailsToRabbitMQ()
        {
            var messages = new List<CommonModels.BulkEmailJobMessage>();
            for (int i = 1; i <= 1000; i++)
            {
                // 999 mail giả lập, mail thứ 1000 là mail thật gửi tới hộp thư của bạn!
                string targetEmail = (i == 1000) ? "luanndhe180066@fpt.edu.vn" : $"testbuyer{i}@example.com";

                messages.Add(new CommonModels.BulkEmailJobMessage
                {
                    ToEmail = targetEmail,
                    CustomSubject = $"[TEST] Cỗ Máy RabbitMQ - Email Của Luan Số {i}",
                    CustomBody = $"Xin chào Luân, kiến trúc High-Performance Ebay Clone đang chạy rất tốt! Hệ thống vừa xử lý 999 email giả lập siêu tốc và cấu hình gửi đúng 1 mail thật tới tay bạn (Email số {i})."
                });
            }

            var emailQueue = HttpContext.RequestServices.GetRequiredService<EbayClone.Services.Background.EmailQueue>();
            await emailQueue.QueueBulkEmailAsync(messages);

            return Ok(new
            {
                Status = "Success",
                Message = $"Tuyệt vời! Đã ném thành công 1000 email vào RabbitMQ (trong đó có 1 mail gửi thật tới luannd...)!",
                Timestamp = System.DateTime.Now
            });
        }
    }

    public class BulkEmailRequest
    {
        public List<string>? ToEmails { get; set; }
        public string Subject { get; set; } = string.Empty;
        public string Body { get; set; } = string.Empty;
        public int Priority { get; set; } = 1;
    }
}
