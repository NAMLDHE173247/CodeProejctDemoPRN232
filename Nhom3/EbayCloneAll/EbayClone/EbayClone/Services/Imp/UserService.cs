using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Threading.Tasks;
using EbayClone.dto.Authentication.request;
using EbayClone.dto.Authentication.response;
using EbayClone.dto.UserManagement.Response;
using EbayClone.dto.Store.Response;
using EbayClone.CustomException;
using EbayClone.Constants;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using EbayClone.Enums;
using EbayClone.dto;
using EbayClone.dto.UserManagement.Response;
using System.Linq;
using System;
using System.Threading.Tasks;

namespace EbayClone.Services.Imp
{
    public class UserService : IUserService
    {
        private readonly SQLServerDBContext _dbContext;
        public UserService(SQLServerDBContext sQLServerDBContext)
        {
            _dbContext = sQLServerDBContext;
        }

        public async Task<(List<(User User, SellerPerformanceDto Metrics)> Results, int TotalItems, int TotalSellers, int ActiveSellers, int BannedSellers, int RestrictedSellers, int SuspendedSellers)> GetAllSellersWithStoresAsync(int page, int pageSize)
        {
            var query = _dbContext.Users
                .Include(u => u.Stores)
                .Where(u => u.Role == "Seller");


            int totalItems = await query.CountAsync();

            int totalSellers = await _dbContext.Users.CountAsync(u => u.Role == "Seller");
            int activeSellers = await _dbContext.Users.CountAsync(u => u.Role == "Seller" && u.Status == UserStatus.Active);
            int bannedSellers = await _dbContext.Users.CountAsync(u => u.Role == "Seller" && u.Status == UserStatus.Banned);
            int restrictedSellers = await _dbContext.Users.CountAsync(u => u.Role == "Seller" && u.Status == UserStatus.Restricted);
            int suspendedSellers = await _dbContext.Users.CountAsync(u => u.Role == "Seller" && u.Status == UserStatus.Suspended);
        
            var users = await query
                .OrderBy(u => u.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var userIds = users.Select(u => u.Id).ToList();
            var twelveMonthsAgo = DateTime.UtcNow.AddMonths(-12);

            var allOrders = await _dbContext.Orders
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.Product)
                .Where(o => userIds.Contains(o.SellerId) && o.Date >= twelveMonthsAgo)
                .ToListAsync();

            var orderIds = allOrders.Select(o => o.Id).ToList();
            var activeDisputes = await _dbContext.Disputes
                .Where(d => orderIds.Contains(d.OrderId) && d.Status != "Resolved" && d.Status != "Cancelled" && d.Status != "Rejected")
                .ToListAsync();

            var results = users.Select(user =>
            {
                var sellerOrders = allOrders.Where(o => o.SellerId == user.Id).ToList();
                int totalOrders = sellerOrders.Count;

                var metrics = new SellerPerformanceDto();

                if (totalOrders > 0)
                {
                    int defectOrders = sellerOrders.Count(o =>
                        o.Status == (int)OrderStatus.CanceledBySeller ||
                        (o.Status == (int)OrderStatus.Disputed && o.IsAdminIntervened));

                    int lateOrders = sellerOrders.Count(o => o.ActualShipDate > o.EstimatedShipDate);

                    int unresolvedOrders = sellerOrders.Count(o => o.Status == (int)OrderStatus.Disputed && o.IsAdminIntervened);

                    metrics.DefectOrders = defectOrders;
                    metrics.DefectRate = (double)defectOrders / totalOrders;
                    metrics.LateOrders = lateOrders;
                    metrics.LateRate = (double)lateOrders / totalOrders;
                    metrics.UnresolvedOrders = unresolvedOrders;
                    metrics.UnresolvedRate = (double)unresolvedOrders / totalOrders;
                }

                // Calculate metrics per store
                if (user.Stores != null)
                {
                    foreach (var store in user.Stores)
                    {
                        var storeOrders = sellerOrders.Where(o => o.OrderItems.Any(oi => oi.Product != null && oi.Product.StoreId == store.Id)).ToList();
                        int storeTotalOrders = storeOrders.Count;

                        var storeMetric = new StorePerformanceDto
                        {
                            StoreId = store.Id,
                            DefectRate = 0,
                            LateRate = 0,
                            UnresolvedRate = 0
                        };

                        if (storeTotalOrders > 0)
                        {
                            int storeDefectOrders = storeOrders.Count(o =>
                                o.Status == (int)OrderStatus.CanceledBySeller ||
                                (o.Status == (int)OrderStatus.Disputed && o.IsAdminIntervened));

                            int storeLateOrders = storeOrders.Count(o => o.ActualShipDate > o.EstimatedShipDate);

                            int storeUnresolvedOrders = storeOrders.Count(o => o.Status == (int)OrderStatus.Disputed && o.IsAdminIntervened);

                            storeMetric.DefectRate = (double)storeDefectOrders / storeTotalOrders;
                            storeMetric.LateRate = (double)storeLateOrders / storeTotalOrders;
                            storeMetric.UnresolvedRate = (double)storeUnresolvedOrders / storeTotalOrders;
                        }

                        storeMetric.ItemsSold = storeOrders.Sum(o => o.OrderItems.Where(oi => oi.Product != null && oi.Product.StoreId == store.Id).Sum(oi => oi.Quantity));
                        storeMetric.ActiveDisputes = activeDisputes.Count(d => storeOrders.Any(o => o.Id == d.OrderId));

                        metrics.StoreMetrics.Add(storeMetric);
                    }
                }

                return (user, metrics);
            }).ToList();

            return (results, totalItems, totalSellers, activeSellers, bannedSellers, restrictedSellers, suspendedSellers);
        }

        public async Task<User> GetUserAsync(string username, string password)
        {
            var normalizedEmail = NormalizeEmail(username);

            User user = await _dbContext.Users
                .Where(u => u.Email == normalizedEmail && u.Password == password)
                .FirstOrDefaultAsync();
            if (user == null)
            {
                throw new AppException(Fail.WRONG_ACCOUNT);
            }
            else
            {
                return user;
            }
        }

        public async Task<User> GetUserAsync(AccountRequestDto account)
        {
            var loginEmail = NormalizeEmail(account.Email ?? account.Username ?? string.Empty);

            User user = await _dbContext.Users
                .Where(u => u.Email == loginEmail && u.Password == account.Password)
                .FirstOrDefaultAsync();

            if (user == null)
            {
                throw new AppException(Fail.WRONG_ACCOUNT);
            }
            else
            {
                return user;
            }
        }

        public async Task<bool> EmailExistsAsync(string email)
        {
            var normalizedEmail = NormalizeEmail(email);
            return await _dbContext.Users
                .AsNoTracking()
                .AnyAsync(u => u.Email == normalizedEmail);
        }

        public async Task<RegisterAccountResponseDto> RegisterPersonalAccountAsync(RegisterPersonalAccountRequestDto request)
        {
            var normalizedEmail = NormalizeEmail(request.Email);
            await EnsureEmailIsAvailableAsync(normalizedEmail);

            var user = new User
            {
                Name = $"{request.FirstName} {request.LastName}".Trim(),
                Email = normalizedEmail,
                Password = request.Password,
                Role = "Buyer",
                AvatarUrl = string.Empty,
                Status = UserStatus.Active,
                PhoneNumber = request.PhoneNumber,
                CreatedAt = DateTime.Now
            };

            await _dbContext.Users.AddAsync(user);
            await _dbContext.SaveChangesAsync();

            await _dbContext.Carts.AddAsync(new Cart
            {
                BuyerId = user.Id,
                Items = new List<CartItem>()
            });
            await _dbContext.SaveChangesAsync();

            return new RegisterAccountResponseDto
            {
                UserId = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                Status = user.Status,
                PhoneNumber = user.PhoneNumber
            };
        }

        public async Task<RegisterAccountResponseDto> RegisterBusinessAccountAsync(RegisterBusinessAccountRequestDto request)
        {
            var normalizedEmail = NormalizeEmail(request.BusinessEmail);
            await EnsureEmailIsAvailableAsync(normalizedEmail);

            var user = new User
            {
                Name = request.BusinessName.Trim(),
                Email = normalizedEmail,
                Password = request.Password,
                Role = "Seller",
                AvatarUrl = string.Empty,
                Status = UserStatus.PendingApproval,
                CreatedAt = DateTime.Now
            };

            await _dbContext.Users.AddAsync(user);
            await _dbContext.SaveChangesAsync();

            if (!string.IsNullOrWhiteSpace(request.Country))
            {
                await _dbContext.IdentityInfos.AddAsync(new IdentityInfo
                {
                    UserId = user.Id,
                    FullName = user.Name,
                    Country = request.Country.Trim()
                });
            }

            int? storeId = null;

            var store = new Store
            {
                Name = user.Name,
                UserId = user.Id,
                AvatarUrl = string.Empty,
                BackGroundUrl = string.Empty
            };

            await _dbContext.Stores.AddAsync(store);
            await _dbContext.SaveChangesAsync();
            storeId = store.Id;

            return new RegisterAccountResponseDto
            {
                UserId = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                Status = user.Status,
                StoreId = storeId
            };
        }

        public async Task<User> GetUserByEmailAsync(string email)
        {
            var normalizedEmail = NormalizeEmail(email);
            var user = await _dbContext.Users.FirstOrDefaultAsync(x => x.Email == normalizedEmail);
            if (user == null)
                throw new AppException(Fail.WRONG_ACCOUNT);
            return user;
        }

        public async Task UpdatePasswordAsync(int userId, string newPassword)
        {
            var user = await _dbContext.Users.FindAsync(userId);
            if (user == null)
                throw new AppException(Fail.WRONG_ACCOUNT);

            user.Password = newPassword; 
            await _dbContext.SaveChangesAsync();
        }

        public async Task<Pagination<UserRespone>> GetPaginatedUsersAsync(int page, int pageSize, string? searchTerm, string? role, List<string>? allowedRolesVisibility = null, int? currentUserId = null)
        {
            if (page <= 0) page = 1;
            if (pageSize <= 0) pageSize = 5;

            var query = _dbContext.Users.AsNoTracking();

            // Lọc không hiển thị SuperAdmin và loại trừ chính tài khoản đang đăng nhập
            query = query.Where(u => u.Role != AppRoles.SuperAdmin);
            
            if (currentUserId.HasValue)
            {
                query = query.Where(u => u.Id != currentUserId.Value);
            }

            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                searchTerm = searchTerm.ToLower();
                query = query.Where(u => u.Name.ToLower().Contains(searchTerm) || 
                                       u.Email.ToLower().Contains(searchTerm));
            }

            if (!string.IsNullOrWhiteSpace(role) && role != "All")
            {
                query = query.Where(u => u.Role == role);
            }

            if (allowedRolesVisibility != null && allowedRolesVisibility.Any())
            {
                query = query.Where(u => allowedRolesVisibility.Contains(u.Role));
            }

            var totalUsers = await query.CountAsync();

            var users = await query
                .OrderBy(u => u.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(u => new UserRespone
                {
                    Id = u.Id,
                    Name = u.Name,
                    Email = u.Email,
                    AvatarUrl = u.AvatarUrl,
                    Role = u.Role,
                    Status = u.Status,
                    IsTracking = u.isTracking,
                    PhoneNumber = u.PhoneNumber
                })
                .ToListAsync();

            return new Pagination<UserRespone>
            {
                Items = users,
                Page = page,
                PageSize = pageSize,
                TotalItems = totalUsers,
                TotalPages = (int)Math.Ceiling((double)totalUsers / pageSize)
            };
        }

        public async Task<bool> BanUserAsync(int userId)
        {
            var user = await _dbContext.Users.FindAsync(userId);
            if (user == null) return false;

            user.Status = UserStatus.Banned;
            await _dbContext.SaveChangesAsync();
            return true;
        }

        public async Task<bool> UnbanUserAsync(int userId)
        {
            var user = await _dbContext.Users.FindAsync(userId);
            if (user == null) return false;

            user.Status = UserStatus.Active;
            await _dbContext.SaveChangesAsync();
            return true;
        }

        public async Task<(bool Success, string Message)> CreateAdminUserAsync(EbayClone.dto.UserManagement.Request.CreateAdminRequestDto req)
        {
            var validRoles = new List<string> { AppRoles.Admin, AppRoles.Support, AppRoles.Monitor, AppRoles.Compliance };
            if (!validRoles.Contains(req.Role))
                return (false, "Role không hợp lệ.");

            var existingUser = await _dbContext.Users.AnyAsync(u => u.Email == req.Email);
            if (existingUser)
                return (false, "Email đã tồn tại.");

            var newUser = new User
            {
                Name = req.Name,
                Email = req.Email,
                Password = req.Password,
                Role = req.Role,
                Status = UserStatus.Active, // 1
                AvatarUrl = "https://ui-avatars.com/api/?name=" + Uri.EscapeDataString(req.Name) + "&background=0D8ABC&color=fff",
                isTracking = false,
                IsTwoFactorEnabled = false
            };

            _dbContext.Users.Add(newUser);
            await _dbContext.SaveChangesAsync();

            return (true, "Tạo tài khoản thành công.");
            }
        private async Task EnsureEmailIsAvailableAsync(string email)
        {
            var exists = await _dbContext.Users.AnyAsync(u => u.Email == email);
            if (exists)
            {
                throw new AppException(HttpStatusCode.BadRequest, 409, "Email already exists.");
            }
        }

        private static string NormalizeEmail(string email)
        {
            return email.Trim().ToLowerInvariant();
        }

    }
}
