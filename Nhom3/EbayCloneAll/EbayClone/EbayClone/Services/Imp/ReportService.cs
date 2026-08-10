using EbayClone.dto.Report;
using EbayClone.Enum;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using EbayClone.Hub;
using Microsoft.AspNetCore.SignalR;
using EbayClone.Queue;
using EbayClone.dto.common;
using Microsoft.AspNetCore.Hosting;

namespace EbayClone.Services.Imp
{
    public class ReportService : IReportService
    {
        private readonly SQLServerDBContext _context;

        private readonly IHubContext<ReportHub> _hubContext;

        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly NotificationChannelQueue _notificationQueue;
        private readonly IWebHostEnvironment _webHostEnvironment;

        public ReportService(
            SQLServerDBContext context,
            IHubContext<ReportHub> hubContext,
            IHttpContextAccessor httpContextAccessor,
            NotificationChannelQueue notificationQueue,
            IWebHostEnvironment webHostEnvironment)
        {
            _context = context;
            _hubContext = hubContext;
            _httpContextAccessor = httpContextAccessor;
            _notificationQueue = notificationQueue;
            _webHostEnvironment = webHostEnvironment;
        }

        // ================================
        // GET ALL REPORTS
        // ================================
        public async Task<List<ReportResponse>> GetAllReportsAsync()
        {
            var reports = await _context.ProductReports
                .AsNoTracking()
                .Include(r => r.Product)
                    .ThenInclude(p => p.Store)
                .Include(r => r.Reporter)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            return reports.Select(r => new ReportResponse
            {
                Id = r.Id,
                ProductName = r.Product?.Name ?? "Unknown Product",
                Seller = r.Product?.Store?.Name ?? "Unknown Seller",
                ReportedBy = r.Reporter?.Name ?? "Unknown User",
                Reason = r.Reason.ToString(),
                Status = r.Status.ToString(),
                CreatedAt = r.CreatedAt,
                ImageUrl = string.IsNullOrEmpty(r.Product?.Images) ? null : $"{_httpContextAccessor.HttpContext?.Request.Scheme}://{_httpContextAccessor.HttpContext?.Request.Host}/{r.Product.Images}"
            }).ToList();
        }

        // ================================
        // FILTER REPORTS
        // ================================
        public async Task<List<ProductReport>> FilterReportsAsync(ReportFilterRequest request)
        {
            var query = _context.ProductReports
                .Include(r => r.Product)
                .AsQueryable();

            if (request.FromDate.HasValue)
                query = query.Where(r => r.CreatedAt >= request.FromDate.Value);

            if (request.ToDate.HasValue)
                query = query.Where(r => r.CreatedAt <= request.ToDate.Value);

            if (!string.IsNullOrEmpty(request.Reason))
            {
                if (System.Enum.TryParse<ReportReason>(request.Reason, true, out var reasonEnum))
                {
                    query = query.Where(r => r.Reason == reasonEnum);
                }
                else if (int.TryParse(request.Reason, out var reasonInt) && System.Enum.IsDefined(typeof(ReportReason), reasonInt))
                {
                    query = query.Where(r => (int)r.Reason == reasonInt);
                }
            }

            if (request.ProductId.HasValue)
                query = query.Where(r => r.ProductId == request.ProductId.Value);

            if (request.ReporterId.HasValue)
                query = query.Where(r => r.ReporterId == request.ReporterId.Value);

            if (request.Status.HasValue)
                query = query.Where(r => r.Status == request.Status.Value);

            if (request.SellerId.HasValue)
                query = query.Where(r => r.Product.StoreId == request.SellerId.Value);

            return await query
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();
        }

        // ================================
        // GET REPORT DETAIL
        // ================================
        public async Task<ReportDetailResponse?> GetReportDetailAsync(int reportId)
        {
            var r = await _context.ProductReports
                .AsNoTracking()
                .Include(report => report.Product)
                    .ThenInclude(p => p.Store)
                .Include(report => report.Reporter)
                .Include(report => report.Evidences)
                .FirstOrDefaultAsync(report => report.Id == reportId);
 
            if (r == null) return null;
 
            var request = _httpContextAccessor.HttpContext?.Request;
            var baseUrl = $"{request?.Scheme}://{request?.Host}";
 
            return new ReportDetailResponse
            {
                Id = r.Id,
                ProductName = r.Product?.Name ?? "Unknown Product",
                Seller = r.Product?.Store?.Name ?? "Unknown Seller",
                ReportedBy = r.Reporter?.Name ?? "Unknown User",
                Reason = r.Reason.ToString(),
                Description = r.Description,
                Status = r.Status,
                AdminNote = r.AdminNote,
                CreatedAt = r.CreatedAt,
                ResolvedAt = r.ResolvedAt,
                EvidenceUrls = r.Evidences.Select(ev => $"{baseUrl}/{ev.Image}").ToList()
            };
        }

        // ================================
        // APPROVE REPORT
        // ================================
        public async Task<bool> ApproveReportAsync(int reportId, string? adminNote)
        {
            var report = await _context.ProductReports
                .FirstOrDefaultAsync(r => r.Id == reportId);

            if (report == null || report.Status != ReportStatus.Pending)
                return false;

            var product = await _context.Products
                .Include(p => p.Store)
                .FirstOrDefaultAsync(p => p.Id == report.ProductId);

            if (product == null)
                return false;

            using var transaction = await _context.Database.BeginTransactionAsync();

            try
            {
                product.ApprovalStatus = 3;
                product.IsVisible = false;

                report.Status = ReportStatus.Approved;
                report.AdminNote = adminNote;
                report.ResolvedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                await _hubContext.Clients.Group("ReportList").SendAsync("ReportUpdated", new
                {
                    id = report.Id,
                    status = report.Status.ToString(),
                    adminNote = report.AdminNote,
                    resolvedAt = report.ResolvedAt
                });

                await _hubContext.Clients.Group(report.Id.ToString()).SendAsync("ReportUpdated", new
                {
                    id = report.Id,
                    status = report.Status.ToString(),
                    adminNote = report.AdminNote,
                    resolvedAt = report.ResolvedAt
                });

                if (report.ReporterId > 0)
                {
                    await _notificationQueue.QueueNotificationAsync(new NotificationMessage
                    {
                        Title = "Báo cáo của bạn được duyệt",
                        Content = $"Báo cáo của bạn cho sản phẩm '{product.Name}' đã được duyệt. Sản phẩm đã bị gỡ theo quy định.",
                        TargetUserIds = new List<int> { report.ReporterId },
                        SendEmail = false
                    });
                }

                if (product.Store != null)
                {
                    await _notificationQueue.QueueNotificationAsync(new NotificationMessage
                    {
                        Title = "Sản phẩm bị khóa do vi phạm",
                        Content = $"Sản phẩm '{product.Name}' của bạn đã bị người dùng báo cáo vi phạm và đã bị quản trị viên khóa lại. Vui lòng kiểm tra.",
                        TargetUserIds = new List<int> { product.Store.UserId },
                        SendEmail = true
                    });
                }

                await transaction.CommitAsync();
                return true;
            }
            catch
            {
                await transaction.RollbackAsync();
                return false;
            }
        }

        // ================================
        // REJECT REPORT
        // ================================
        public async Task<bool> RejectReportAsync(int reportId, string? adminNote)
        {
            var report = await _context.ProductReports
                .Include(r => r.Product)
                .FirstOrDefaultAsync(r => r.Id == reportId);

            if (report == null || report.Status != ReportStatus.Pending)
                return false;

            report.Status = ReportStatus.Rejected;
            report.AdminNote = adminNote;
            report.ResolvedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group("ReportList").SendAsync("ReportUpdated", new
            {
                id = report.Id,
                status = report.Status.ToString(),
                adminNote = report.AdminNote,
                resolvedAt = report.ResolvedAt
            });

            await _hubContext.Clients.Group(report.Id.ToString()).SendAsync("ReportUpdated", new
            {
                id = report.Id,
                status = report.Status.ToString(),
                adminNote = report.AdminNote,
                resolvedAt = report.ResolvedAt
            });

            if (report.ReporterId > 0 && report.Product != null)
            {
                await _notificationQueue.QueueNotificationAsync(new NotificationMessage
                {
                    Title = "Báo cáo không được duyệt",
                    Content = $"Báo cáo của bạn cho sản phẩm '{report.Product.Name}' không được duyệt. Lý do: {adminNote ?? "Không có vi phạm"}.",
                    TargetUserIds = new List<int> { report.ReporterId },
                    SendEmail = false
                });
            }

            return true;
        }

        public async Task<bool> CreateReportAsync(CreateReportRequest request, int userId)
        {
            // 1. Validate product
            var product = await _context.Products
                .Include(p => p.Store)
                .FirstOrDefaultAsync(p => p.Id == request.ProductId);

            if (product == null)
                return false;

            // 2. Prevent self-report
            if (product.Store != null && product.Store.UserId == userId)
                return false;

            // 3. Prevent duplicate pending report
            var existing = await _context.ProductReports
                .FirstOrDefaultAsync(r =>
                    r.ProductId == request.ProductId &&
                    r.ReporterId == userId &&
                    r.Status == ReportStatus.Pending);

            if (existing != null)
                return false;

            using var transaction = await _context.Database.BeginTransactionAsync();

            try
            {
                // 4. Create report
                var report = new ProductReport
                {
                    ProductId = request.ProductId,
                    ReporterId = userId,
                    Reason = request.Reason,
                    Description = request.Description,
                    Status = ReportStatus.Pending,
                    CreatedAt = DateTime.UtcNow
                };

                _context.ProductReports.Add(report);
                await _context.SaveChangesAsync();

                // 5. Handle uploaded evidence images
                if (request.Images != null && request.Images.Count > 0)
                {
                    var uploadsRoot = _webHostEnvironment.WebRootPath;
                    if (string.IsNullOrWhiteSpace(uploadsRoot))
                    {
                        uploadsRoot = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
                    }

                    var folder = Path.Combine(uploadsRoot, "uploads", "reports");

                    if (!Directory.Exists(folder))
                        Directory.CreateDirectory(folder);

                    foreach (var file in request.Images)
                    {
                        if (file.Length == 0) continue;
                        if (!file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase)) continue;

                        var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
                        var path = Path.Combine(folder, fileName);

                        using var stream = new FileStream(path, FileMode.Create);
                        await file.CopyToAsync(stream);

                        _context.ReportEvidences.Add(new ReportEvidence
                        {
                            ReportId = report.Id,
                            Image = $"uploads/reports/{fileName}"
                        });
                    }

                    await _context.SaveChangesAsync();
                }

                await transaction.CommitAsync();

                // 6. Notify admin via SignalR
                await _hubContext.Clients.Group("Admin").SendAsync("NewReport", new
                {
                    id = report.Id,
                    productId = report.ProductId,
                    reason = report.Reason.ToString(),
                    createdAt = report.CreatedAt
                });

                return true;
            }
            catch
            {
                await transaction.RollbackAsync();
                return false;
            }
        }

    }
}