using EbayClone.Constants;
using EbayClone.dto.UserManagement.Response;
using EbayClone.Services.Interface;
using System.Threading.Tasks;
using System.Security.Claims;
using EbayClone.dto;
using EbayClone.Model;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EbayClone.Filters;
using Microsoft.AspNetCore.Authorization;

namespace EbayClone.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [InternalIpFilter]
    [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
    public class UserController : ControllerBase
    {
        private readonly SQLServerDBContext _context;
        private readonly IUserService _userService;

        public UserController(SQLServerDBContext context, IUserService userService)
        {
            _context = context;
            _userService = userService;
        }

        [HttpGet("sellers")]
        public async Task<IActionResult> GetSellers(int page = 1, int pageSize = 5)
        {
            if (page <= 1) page = 1;
            if (pageSize <= 0) pageSize = 5;

            var (usersWithMetrics, totalItems, totalSellers, activeSellers, bannedSellers, restrictedSellers, suspendedSellers) = await _userService.GetAllSellersWithStoresAsync(page, pageSize);
            var result = usersWithMetrics.Select(u => EbayClone.Mapper.UserMapper.ToSellerResponse(u.User, u.Metrics)).ToList();

            var pagination = new SellerPaginationResponseDto
            {
                Items = result,
                Page = page,
                PageSize = pageSize,
                TotalItems = totalItems,
                TotalPages = (int)Math.Ceiling((double)totalItems / pageSize),
                TotalSellers = totalSellers,
                ActiveSellers = activeSellers,
                BannedSellers = bannedSellers,
                RestrictedSellers = restrictedSellers,
                SuspendedSellers = suspendedSellers
            };

            return Ok(new ApiResponse<SellerPaginationResponseDto>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = pagination
            });
        }

        [HttpGet]
        public async Task<IActionResult> GetUsers(int page = 1, int pageSize = 5, string? searchTerm = null, string? role = null)
        {
            var currentUserRole = User.FindFirstValue(ClaimTypes.Role);
            var currentUserIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            int? currentUserId = string.IsNullOrEmpty(currentUserIdStr) ? null : int.Parse(currentUserIdStr);
            List<string>? allowedRolesVisibility = null;

            if (currentUserRole == AppRoles.SuperAdmin)
            {
                // SuperAdmin chỉ xem các loại Admin khác (không xem Seller, Buyer)
                allowedRolesVisibility = new List<string> { AppRoles.Admin, AppRoles.Support, AppRoles.Monitor, AppRoles.Compliance };
            }
            else
            {
                // Admin thường chỉ được xem Seller và Buyer
                allowedRolesVisibility = new List<string> { AppRoles.Seller, AppRoles.Buyer };
            }

            // Nếu request yêu cầu filter một role cụ thể mà role đó không nằm trong danh sách cho phép xem, trả về rỗng
            if (!string.IsNullOrWhiteSpace(role) && role != "All" && !allowedRolesVisibility.Contains(role))
            {
                return Ok(new ApiResponse<Pagination<UserRespone>>
                {
                    Status = Success.USERS.Status,
                    Code = Success.USERS.Code,
                    Data = new Pagination<UserRespone> { Items = new List<UserRespone>(), TotalItems = 0, TotalPages = 0, Page = page, PageSize = pageSize }
                });
            }

            var pagination = await _userService.GetPaginatedUsersAsync(page, pageSize, searchTerm, role, allowedRolesVisibility, currentUserId);

            return Ok(new ApiResponse<Pagination<UserRespone>>
            {
                Status = Success.USERS.Status,
                Code = Success.USERS.Code,
                Data = pagination
            });
        }

        [HttpPut("ban/{id}")]
        public async Task<IActionResult> BanUser(int id)
        {
            var currentUserRole = User.FindFirstValue(ClaimTypes.Role);
            var targetUser = await _context.Users.FindAsync(id);
            if (targetUser == null) return HandleFail(Fail.FAIL_BAN);

            // Chỉ SuperAdmin mới được ban tài khoản quản trị (tất cả các role khác ngoài Seller/Buyer)
            if (currentUserRole != AppRoles.SuperAdmin && targetUser.Role != AppRoles.Seller && targetUser.Role != AppRoles.Buyer)
                return StatusCode(403, new ApiResponse<object> { Status = "FORBIDDEN", Code = 403, Data = new { message = "Bạn không có quyền khóa tài khoản quản trị viện khác." } });

            // SuperAdmin cũng không được tự ban bản thân
            if (currentUserRole == AppRoles.SuperAdmin && targetUser.Role == AppRoles.SuperAdmin && targetUser.Id == int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)))
                 return StatusCode(403, new ApiResponse<object> { Status = "FORBIDDEN", Code = 403, Data = new { message = "Bạn không thể tự khóa chính mình." } });


            var result = await _userService.BanUserAsync(id);
            if (!result) return HandleFail(Fail.FAIL_BAN);

            return Ok(new ApiResponse<object>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = new { message = "User banned", userId = id }
            });
        }

        [HttpPut("unban/{id}")]
        public async Task<IActionResult> UnbanUser(int id)
        {
            var currentUserRole = User.FindFirstValue(ClaimTypes.Role);
            var targetUser = await _context.Users.FindAsync(id);
            if (targetUser == null) return HandleFail(Fail.FAIL_UNBAN);

            // Chỉ SuperAdmin mới được unban tài khoản quản trị
            if (currentUserRole != AppRoles.SuperAdmin && targetUser.Role != AppRoles.Seller && targetUser.Role != AppRoles.Buyer)
                return StatusCode(403, new ApiResponse<object> { Status = "FORBIDDEN", Code = 403, Data = new { message = "Bạn không có quyền mở khóa tài khoản quản trị viện khác." } });


            var result = await _userService.UnbanUserAsync(id);
            if (!result) return HandleFail(Fail.FAIL_UNBAN);

            return Ok(new ApiResponse<object>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = new { message = "User unbanned", userId = id }
            });
        }

        [HttpPost("admin")]
        public async Task<IActionResult> CreateAdminUser([FromBody] EbayClone.dto.UserManagement.Request.CreateAdminRequestDto req)
        {
            var currentUserRole = User.FindFirstValue(ClaimTypes.Role);
            if (currentUserRole != AppRoles.SuperAdmin)
                return StatusCode(403, new ApiResponse<object> { Status = "FORBIDDEN", Code = 403, Data = new { message = "Chỉ SuperAdmin mới được tạo tài khoản quản trị." } });

            var result = await _userService.CreateAdminUserAsync(req);
            
            if (!result.Success)
                return BadRequest(new ApiResponse<object> { Status = "FAIL", Code = 400, Data = new { message = result.Message } });

            return Ok(new ApiResponse<object> { Status = "SUCCESS", Code = 200, Data = new { message = result.Message } });
        }

        private IActionResult HandleFail(Fail fail)
        {
            return StatusCode((int)fail.HttpStatusCode, new ApiResponse<object>
            {
                Status = "FAIL",
                Code = fail.Code,
                Data = new { Message = fail.Message }
            });
        }
    }
}
