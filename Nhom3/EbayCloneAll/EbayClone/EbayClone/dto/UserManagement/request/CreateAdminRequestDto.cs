using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.UserManagement.Request
{
    public class CreateAdminRequestDto
    {
        [Required(ErrorMessage = "Vui lòng nhập họ và tên.")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng nhập email.")]
        [EmailAddress(ErrorMessage = "Email không đúng định dạng.")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng nhập mật khẩu.")]
        [MinLength(6, ErrorMessage = "Mật khẩu phải dài ít nhất 6 ký tự.")]
        public string Password { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng chọn quyền hạn.")]
        public string Role { get; set; } = string.Empty;
    }
}
