using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.Model;
using EbayClone.Services.Interface;
using EbayClone.dto.AccountApproval.Request;
using EbayClone.dto.AccountApproval.Response;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace EbayClone.Services.Imp
{
    public class AccountApprovalService : IAccountApprovalService
    {
        private readonly SQLServerDBContext _dbContext;
        private readonly IEmailService _emailService;
        private readonly ILogger<AccountApprovalService> _logger;

        public AccountApprovalService(
            SQLServerDBContext dbContext,
            IEmailService emailService,
            ILogger<AccountApprovalService> logger)
        {
            _dbContext = dbContext;
            _emailService = emailService;
            _logger = logger;
        }

        public async Task<PendingAccountResponse> ValidateAndRegisterAsync(RegisterWithApprovalRequest req)
        {
            // 1. Basic check
            if (await _dbContext.Users.AnyAsync(u => u.Email == req.Email))
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, "Email already exists.");
            }

            // 2. Risk Scoring
            int score = CalculateRiskScore(req);

            // 3. Status determination
            int status = UserStatus.PendingApproval;
            if (score < 30) status = UserStatus.Approved;
            else if (score >= 70) status = UserStatus.Rejected;

            // 4. Create User
            var user = new User
            {
                Name = req.Name,
                Email = req.Email,
                Password = req.Password, // Should be hashed in real scenario, keeping it simple as per existing code
                Role = req.Role,
                AvatarUrl = string.Empty,
                Status = status,
                RiskScore = score,
                CreatedAt = DateTime.Now
            };

            if (status == UserStatus.Approved)
            {
                user.ApprovedAt = DateTime.Now;
            }
            else if (status == UserStatus.Rejected)
            {
                user.RejectedAt = DateTime.Now;
                user.RejectReason = "Auto-rejected due to high risk score.";
            }

            _dbContext.Users.Add(user);
            await _dbContext.SaveChangesAsync();

            // 5. Create Info records
            var identity = new IdentityInfo
            {
                UserId = user.Id,
                FullName = req.FullName,
                DOB = req.DOB,
                Address = req.Address,
                Country = req.Country
            };
            _dbContext.IdentityInfos.Add(identity);

            var tax = new TaxInfo
            {
                UserId = user.Id,
                TaxNumber = req.TaxNumber,
                TaxType = req.TaxType
            };
            _dbContext.TaxInfos.Add(tax);

            var bank = new BankAccounts
            {
                UserId = user.Id,
                BankName = req.BankName,
                AccountNumber = req.AccountNumber,
                AccountHolderName = req.AccountHolderName
            };
            _dbContext.BankAccounts.Add(bank);

            if (!string.IsNullOrEmpty(req.DocumentBase64))
            {
                // In a real app, save file to wwwroot and store path
                // Simulating saving
                var doc = new Documents
                {
                    UserId = user.Id,
                    FilePath = $"/uploads/docs/{user.Id}_{Guid.NewGuid()}{req.DocumentExtension}",
                    Status = 0,
                    UploadedAt = DateTime.Now
                };
                _dbContext.Documents.Add(doc);
            }

            await _dbContext.SaveChangesAsync();

            // 6. Send Mail
            if (status == UserStatus.Approved)
            {
                await _emailService.SendAsync(user.Email, "Welcome Seller", "Congratulations! Your account has been approved.");
            }
            else if (status == UserStatus.Rejected)
            {
                await _emailService.SendAsync(user.Email, "Update info", "Your application was rejected. Please review and update your information.");
            }

            return MapToResponse(user);
        }

        public async Task BulkApproveAsync(BulkApprovalRequest req, int adminId)
        {
            var users = await _dbContext.Users
                .Where(u => req.UserIds.Contains(u.Id) && u.Status == UserStatus.PendingApproval)
                .ToListAsync();

            if (!users.Any()) return;

            foreach (var user in users)
            {
                user.Status = UserStatus.Approved;
                user.ApprovedAt = DateTime.Now;
                user.ApprovedBy = adminId;
            }

            await _dbContext.SaveChangesAsync();

            var emails = users.Select(u => u.Email).ToList();
            await _emailService.SendBulkAsync(emails, "Welcome Seller", "Your accounts have been approved by Admin.");
        }

        public async Task BulkRejectAsync(BulkApprovalRequest req, int adminId)
        {
            var users = await _dbContext.Users
                .Where(u => req.UserIds.Contains(u.Id) && (u.Status == UserStatus.PendingApproval || u.Status == UserStatus.Approved))
                .ToListAsync();

            if (!users.Any()) return;

            foreach (var user in users)
            {
                user.Status = UserStatus.Rejected;
                user.RejectedAt = DateTime.Now;
                user.RejectedBy = adminId;
                user.RejectReason = req.RejectReason ?? "Manual rejection by Admin.";
            }

            await _dbContext.SaveChangesAsync();

            var emails = users.Select(u => u.Email).ToList();
            await _emailService.SendBulkAsync(emails, "Update info", $"Your account application has been rejected. Reason: {req.RejectReason}");
        }

        public async Task<List<PendingAccountResponse>> GetAccountsByStatusAsync(int? status, int page, int pageSize)
        {
            var query = _dbContext.Users
                .Include(u => u.IdentityInfo)
                .Include(u => u.TaxInfo)
                .Include(u => u.Documents)
                .Include(u => u.BankAccounts)
                .AsQueryable();

            if (status.HasValue)
            {
                query = query.Where(u => u.Status == status.Value);
            }
            else
            {
                query = query.Where(u => u.Status >= 10); // All approval related statuses
            }

            var users = await query
                .OrderByDescending(u => u.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return users.Select(MapToResponse).ToList();
        }

        public async Task UnrejectAccountAsync(int userId, int adminId)
        {
            var user = await _dbContext.Users.FindAsync(userId);
            if (user == null || user.Status != UserStatus.Rejected) return;

            user.Status = UserStatus.PendingApproval;
            user.RejectedAt = null;
            user.RejectedBy = null;
            user.RejectReason = null;

            await _dbContext.SaveChangesAsync();
        }

        public async Task MarkNeedMoreInfoAsync(int userId, int adminId)
        {
            var user = await _dbContext.Users.FindAsync(userId);
            if (user == null) return;

            user.Status = UserStatus.NeedMoreInfo;
            await _dbContext.SaveChangesAsync();

            await _emailService.SendAsync(user.Email, "Additional info required", "We need more information to process your account. Please update your profile.");
        }

        public async Task AutoApproveEligibleAccountsAsync()
        {
            var users = await _dbContext.Users
                .Where(u => u.Status == UserStatus.PendingApproval && u.RiskScore <= 30)
                .ToListAsync();

            if (!users.Any()) return;

            foreach (var user in users)
            {
                user.Status = UserStatus.Approved;
                user.ApprovedAt = DateTime.Now;
            }

            await _dbContext.SaveChangesAsync();

            var emails = users.Select(u => u.Email).ToList();
            await _emailService.SendBulkAsync(emails, "Welcome Seller", "Your account has been automatically approved!");
        }

        private int CalculateRiskScore(RegisterWithApprovalRequest req)
        {
            int score = 0;

            // 1. Email lạ (+20)
            string[] commonProviders = { "gmail.com", "yahoo.com", "outlook.com", "hotmail.com" };
            string domain = req.Email.Split('@').Last().ToLower();
            if (!commonProviders.Contains(domain))
            {
                score += 20;
            }

            // 2. Thiếu document (+30)
            if (string.IsNullOrEmpty(req.DocumentBase64))
            {
                score += 30;
            }

            // 3. Bank chưa verify (+40)
            // For registration, we assume it's not verified yet unless simulated otherwise
            score += 40;

            // 4. Tên bất thường (+10)
            if (req.Name.Length < 3 || Regex.IsMatch(req.Name, @"\d"))
            {
                score += 10;
            }

            return score;
        }

        private PendingAccountResponse MapToResponse(User user)
        {
            return new PendingAccountResponse
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                RiskScore = user.RiskScore,
                Status = user.Status,
                StatusName = GetStatusName(user.Status),
                CreatedAt = user.CreatedAt,
                ApprovedAt = user.ApprovedAt,
                RejectedAt = user.RejectedAt,
                RejectReason = user.RejectReason,
                Identity = user.IdentityInfo == null ? null : new IdentityInfoDto
                {
                    FullName = user.IdentityInfo.FullName,
                    DOB = user.IdentityInfo.DOB ?? DateTime.MinValue,
                    Address = user.IdentityInfo.Address,
                    Country = user.IdentityInfo.Country
                },
                Tax = user.TaxInfo == null ? null : new TaxInfoDto
                {
                    TaxNumber = user.TaxInfo.TaxNumber,
                    TaxType = user.TaxInfo.TaxType
                },
                HasDocument = user.Documents.Any(),
                BankVerified = user.BankAccounts.Any(b => b.IsVerified)
            };
        }

        private string GetStatusName(int status)
        {
            return status switch
            {
                UserStatus.PendingApproval => "Pending Approval",
                UserStatus.Approved => "Approved",
                UserStatus.Rejected => "Rejected",
                UserStatus.NeedMoreInfo => "Need More Info",
                _ => "Unknown"
            };
        }
    }
}
