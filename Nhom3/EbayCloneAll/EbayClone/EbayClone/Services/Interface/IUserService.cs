using System.Collections.Generic;
using System.Threading.Tasks;
using EbayClone.dto.Authentication.request;
using EbayClone.dto.Authentication.response;
using EbayClone.dto.UserManagement.Response;
using EbayClone.dto.UserManagement.Request;
using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface IUserService
    {
        public Task<User> GetUserAsync(string username, string password);
        public Task<User> GetUserAsync(AccountRequestDto account);
        Task<bool> EmailExistsAsync(string email);
        Task<RegisterAccountResponseDto> RegisterPersonalAccountAsync(RegisterPersonalAccountRequestDto request);
        Task<RegisterAccountResponseDto> RegisterBusinessAccountAsync(RegisterBusinessAccountRequestDto request);
        Task<User> GetUserByEmailAsync(string email);
        Task UpdatePasswordAsync(int userId, string newPassword);
        Task<(List<(User User, SellerPerformanceDto Metrics)> Results, int TotalItems, int TotalSellers, int ActiveSellers, int BannedSellers, int RestrictedSellers, int SuspendedSellers)> GetAllSellersWithStoresAsync(int page, int pageSize);
        // Task<EbayClone.dto.Pagination<EbayClone.dto.UserManagement.Response.UserRespone>> GetPaginatedUsersAsync(int page, int pageSize, string? searchTerm, string? role);
        //Task<(List<(User User, SellerPerformanceDto Metrics)>, int)> GetAllSellersWithStoresAsync(int page, int pageSize);
        Task<EbayClone.dto.Pagination<EbayClone.dto.UserManagement.Response.UserRespone>> GetPaginatedUsersAsync(int page, int pageSize, string? searchTerm, string? role, List<string>? allowedRolesVisibility = null, int? currentUserId = null);
        Task<bool> BanUserAsync(int userId);
        Task<bool> UnbanUserAsync(int userId);
        Task<(bool Success, string Message)> CreateAdminUserAsync(CreateAdminRequestDto req);
    }
}
