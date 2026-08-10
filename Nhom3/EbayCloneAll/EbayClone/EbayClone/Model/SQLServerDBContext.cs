using EbayClone.Models;
using EbayClone.Services.Inf;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using System.Security.Claims;

namespace EbayClone.Model
{
    public class SQLServerDBContext : DbContext
    {
        private readonly IHttpContextAccessor _http;

        public SQLServerDBContext(
     DbContextOptions<SQLServerDBContext> options,
     IHttpContextAccessor http
 ) : base(options)
        {
            _http = http;
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Product> Products { get; set; }
        public DbSet<Store> Stores { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<OrderItem> OrderItems { get; set; }
        public DbSet<Payment> Payments { get; set; }
        public DbSet<Category> Categories { get; set; }
        public DbSet<Tag> Tags { get; set; }
        public DbSet<Promotion> Promotions { get; set; }
        public DbSet<Interaction> Interactions { get; set; }
        public DbSet<UserAction> UserActions { get; set; }
        public DbSet<Branch> Branches { get; set; }
        public DbSet<Dispute> Disputes { get; set; }
        public DbSet<DisputeEvidence> DisputeEvidences { get; set; }
        public DbSet<DisputeLogs> DisputeLogs { get; set; }
        public DbSet<Feedback> Feedbacks { get; set; }
        public DbSet<ProductVariant> ProductVariants { get; set; }
        public DbSet<ShippingInfor> ShippingInfors { get; set; }
        public DbSet<RefreshToken> RefreshTokens { get; set; }
        public DbSet<Cart> Carts { get; set; }
        public DbSet<CartItem> CartItems { get; set; }

        public DbSet<Auction> Auctions { get; set; }
        public DbSet<AuctionBid> AuctionBids { get; set; }
        public DbSet<SellerAlert> SellerAlerts { get; set; }
        public DbSet<SellerEnforcementCase> SellerEnforcementCases { get; set; }
        public DbSet<SellerRiskSnapshot> SellerRiskSnapshots { get; set; }
        public DbSet<ProductReport> ProductReports { get; set; }
        public DbSet<ReportEvidence> ReportEvidences { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<EmailTemplate> EmailTemplates { get; set; }

        public DbSet<IdentityInfo> IdentityInfos { get; set; }
        public DbSet<Documents> Documents { get; set; }
        public DbSet<BankAccounts> BankAccounts { get; set; }
        public DbSet<TaxInfo> TaxInfos { get; set; }

        public DbSet<ProductSearchKeyword> ProductSearchKeywords { get; set; }
        public DbSet<TrackingLog> TrackingLogs { get; set; }
        public DbSet<TrackingLogDedup> TrackingLogDedups { get; set; }
        public DbSet<AuditLogSensitiveData> AuditLogSensitiveDatas { get; set; }
        public DbSet<ApiRequestLog> ApiRequestLogs { get; set; }
        public DbSet<ApiEndpointMinuteStat> ApiEndpointMinuteStats { get; set; }
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // 1. Cấu hình cho Order (GIỮ NGUYÊN)
            modelBuilder.Entity<Order>()
                .HasOne(o => o.Seller)
                .WithMany()
                .HasForeignKey(o => o.SellerId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Order>()
                .HasOne(o => o.Buyer)
                .WithMany()
                .HasForeignKey(o => o.BuyerId)
                .OnDelete(DeleteBehavior.Restrict);

            // 2. Cấu hình cho Product
            // --- BẠN PHẢI XÓA ĐOẠN NÀY ĐI VÌ Product KHÔNG CÒN Seller NỮA ---
            // modelBuilder.Entity<Product>()
            //    .HasOne(p => p.Seller)      <-- Lỗi ở dòng này
            //    .WithMany()
            //    .HasForeignKey(p => p.SellerId)
            //    .OnDelete(DeleteBehavior.Restrict);
            // ---------------------------------------------------------------

            // CHỈ GIỮ LẠI ĐOẠN CẤU HÌNH STORE:
            modelBuilder.Entity<Product>()
                .HasOne(p => p.Store)
                .WithMany()
                .HasForeignKey(p => p.StoreId)
                .OnDelete(DeleteBehavior.Restrict);

            // 3. Cấu hình cho Auction
            modelBuilder.Entity<Auction>()
                .Property(a => a.RowVersion)
                .IsRowVersion();

            modelBuilder.Entity<Auction>()
                .HasOne(a => a.Winner)
                .WithMany()
                .HasForeignKey(a => a.WinnerId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<AuctionBid>()
                .HasOne(ab => ab.Auction)
                .WithMany(a => a.Bids)
                .HasForeignKey(ab => ab.AuctionId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<AuctionBid>()
                .HasOne(ab => ab.User)
                .WithMany()
                .HasForeignKey(ab => ab.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            // Configure DisputeEvidence to not cascade on UploadedBy to prevent multiple cascade paths
            modelBuilder.Entity<DisputeEvidence>()
                .HasOne(de => de.UploadedBy)
                .WithMany()
                .HasForeignKey(de => de.UploadedById)
                .OnDelete(DeleteBehavior.Restrict);

            // Configure DisputeLogs to not cascade on PerformedBy to prevent multiple cascade paths
            modelBuilder.Entity<DisputeLogs>()
                .HasOne(dl => dl.PerformedBy)
                .WithMany()
                .HasForeignKey(dl => dl.PerformedById)
                .OnDelete(DeleteBehavior.Restrict);
            modelBuilder.Entity<ProductSearchKeyword>(entity =>
            {
                // 1. Composite Key làm Clustered Index (Keyword đứng đầu để tìm nhanh)
                entity.HasKey(k => new { k.Keyword, k.ProductId });
                // 2. Tối ưu dung lượng cột Keyword
                entity.Property(k => k.Keyword)
                      .HasMaxLength(100)
                      .IsUnicode(false); // Chuyển về kiểu VARCHAR (không dấu tốn ít byte hơn)
                // 3. Index ngược trên ProductId để hỗ trợ xóa/cập nhật
                entity.HasIndex(k => k.ProductId);
            });

            // Account Approval Configurations
            modelBuilder.Entity<IdentityInfo>()
                .HasOne(i => i.User)
                .WithOne(u => u.IdentityInfo)
                .HasForeignKey<IdentityInfo>(i => i.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Documents>()
                .HasOne(d => d.User)
                .WithMany(u => u.Documents)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<BankAccounts>()
                .HasOne(b => b.User)
                .WithMany(u => u.BankAccounts)
                .HasForeignKey(b => b.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<TaxInfo>()
                .HasOne(t => t.User)
                .WithOne(u => u.TaxInfo)
                .HasForeignKey<TaxInfo>(t => t.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            modelBuilder.Entity<TrackingLog>(entity =>
            {
                entity.HasIndex(t => new { t.EntityType, t.UserId });
            });
            modelBuilder.Entity<TrackingLogDedup>(entity =>
            {
                entity.HasKey(x => x.TrackingLogId);

                entity.HasIndex(x => x.FirstSeenAt);
            });
            modelBuilder.Entity<ApiRequestLog>(entity =>
            {
                entity.HasIndex(x => x.CreatedAtUtc);
                entity.HasIndex(x => new { x.RouteTemplate, x.Method, x.CreatedAtUtc });
                entity.HasIndex(x => new { x.StatusCode, x.CreatedAtUtc });
            });
            modelBuilder.Entity<ApiEndpointMinuteStat>(entity =>
            {
                entity.HasKey(x => new { x.BucketStartUtc, x.Method, x.RouteTemplate });

                entity.Property(x => x.Method)
                    .HasMaxLength(16);

                entity.Property(x => x.RouteTemplate)
                    .HasMaxLength(256);

                entity.HasIndex(x => x.BucketStartUtc);
                entity.HasIndex(x => new { x.RouteTemplate, x.BucketStartUtc });
            });

            modelBuilder.Entity<ProductReport>()
                .Property(r => r.Reason)
                .HasConversion<string>();
            modelBuilder.Entity<AuditLog>(entity =>
            {
                entity.Property(x => x.OldData).HasColumnType("nvarchar(max)");
                entity.Property(x => x.NewData).HasColumnType("nvarchar(max)");

                entity.HasMany(x => x.SensitiveData)
                      .WithOne(x => x.AuditLog)
                      .HasForeignKey(x => x.AuditLogId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<AuditLogSensitiveData>(entity =>
            {
                entity.Property(x => x.OldValueProtected).HasColumnType("nvarchar(max)");
                entity.Property(x => x.NewValueProtected).HasColumnType("nvarchar(max)");

                entity.HasIndex(x => x.AuditLogId);
                entity.HasIndex(x => new { x.AuditLogId, x.FieldName });
            });

            modelBuilder.Entity<ReportEvidence>(entity =>
            {
                entity.HasKey(re => re.Id);
                entity.HasOne(re => re.Report)
                      .WithMany(r => r.Evidences)
                      .HasForeignKey(re => re.ReportId)
                      .OnDelete(DeleteBehavior.Cascade);
            });
        }
        public override async Task<int> SaveChangesAsync(
    CancellationToken cancellationToken = default)
        {
            int? userId = GetUserId();

            var http = _http.HttpContext;
            string? ip = http?.Connection?.RemoteIpAddress?.ToString();
            string? userAgent = http?.Request?.Headers["User-Agent"].ToString();
            string? endpoint = http?.Request?.Path;
            string? method = http?.Request?.Method;
            var protector = this.GetService<IAuditDataProtectionService>();
            var auditItems = AuditLogInterceptor.CreateAuditLogs(
                this,
                userId,
                ip,
                userAgent,
                endpoint,
                method,
                protector
            );

            var result = await base.SaveChangesAsync(cancellationToken);

            foreach (var item in auditItems)
            {
                var log = item.AuditLog;

                if (string.IsNullOrEmpty(log.EntityId) && log.Entry != null)
                {
                    var pk = log.Entry.Properties.FirstOrDefault(p => p.Metadata.IsPrimaryKey());
                    if (pk?.CurrentValue != null)
                        log.EntityId = pk.CurrentValue.ToString();
                }

                log.Entry = null;
            }

            if (auditItems.Any())
            {
                var auditQueue = this.GetService<IAuditLogService>();

                foreach (var item in auditItems)
                {
                    await auditQueue.PushLogAsync(item);
                }
            }

            return result;
        }

        private int? GetUserId()
        {
            try
            {
                var user = _http.HttpContext?.User;

                if (user?.Identity?.IsAuthenticated == true)
                {
                    var claim = user.Claims.FirstOrDefault(c =>
                        c.Type == "userId" ||
                        c.Type == ClaimTypes.NameIdentifier);

                    if (claim != null)
                        return int.Parse(claim.Value);
                }
            }
            catch { }

            return null;
        }
    }
}
