using EbayClone.dto;
using EbayClone.Model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace EbayClone.Controllers.Notifications
{
    [Route("api/notifications")]
    [ApiController]
    [Authorize]
    public class NotificationController : ControllerBase
    {
        private readonly SQLServerDBContext _context;

        public NotificationController(SQLServerDBContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Lấy 20 thông báo mới nhất của user hiện tại
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetMyNotifications()
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier)
                           ?? User.FindFirstValue("id");

            if (!int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var notifications = await _context.Notifications
                .Where(n => n.UserId == userId)
                .OrderByDescending(n => n.CreatedAt)
                .Take(20)
                .Select(n => new
                {
                    n.Id,
                    n.Title,
                    n.Content,
                    n.IsRead,
                    n.CreatedAt
                })
                .ToListAsync();

            return Ok(new ApiResponse<object>
            {
                Status = "Success",
                Code = 200,
                Data = notifications
            });
        }

        /// <summary>
        /// Đánh dấu tất cả thông báo là đã đọc
        /// </summary>
        [HttpPost("read-all")]
        public async Task<IActionResult> MarkAllAsRead()
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier)
                           ?? User.FindFirstValue("id");

            if (!int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var unread = await _context.Notifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .ToListAsync();

            foreach (var n in unread)
                n.IsRead = true;

            await _context.SaveChangesAsync();

            return Ok(new ApiResponse<string>
            {
                Status = "Success",
                Code = 200,
                Data = "Marked all as read"
            });
        }

        /// <summary>
        /// Đánh dấu một thông báo cụ thể là đã đọc
        /// </summary>
        [HttpPost("{id}/read")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier)
                           ?? User.FindFirstValue("id");

            if (!int.TryParse(userIdStr, out int userId))
                return Unauthorized();

            var notification = await _context.Notifications
                .FirstOrDefaultAsync(n => n.Id == id && n.UserId == userId);

            if (notification == null)
            {
                return NotFound(new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 404,
                    Data = "Không tìm thấy thông báo hoặc bạn không có quyền truy cập"
                });
            }

            if (!notification.IsRead)
            {
                notification.IsRead = true;
                await _context.SaveChangesAsync();
            }

            return Ok(new ApiResponse<string>
            {
                Status = "Success",
                Code = 200,
                Data = "Marked as read"
            });
        }
    }
}
