using System.Collections.Generic;
using System.Threading.Tasks;

namespace EbayClone.Services.Interface
{
    public interface ISystemEmailService
    {
        /// <summary>
        /// Gửi một email hệ thống (như Khóa tài khoản, Mật khẩu mới) bằng TemplateCode định sẵn.
        /// </summary>
        Task SendEmailAsync(string templateCode, string toEmail, object payload);

        /// <summary>
        /// Gửi email hệ thống hàng loạt (cùng 1 nội dung payload) cho danh sách người nhận.
        /// </summary>
        Task SendBulkEmailAsync(string templateCode, List<string> toEmails, object payload);
    }
}
