using System.Collections.Generic;
using System.Threading.Tasks;
using EbayClone.dto.Dispute.Request;
using EbayClone.dto.Dispute.Response;
using EbayClone.dto.DisputeBuyerSeller.Request;
using EbayClone.Enums;

namespace EbayClone.Services.Interface
{
    public interface IDisputeBuyerSellerService
    {
        // ============================
        // BUYER ACTIONS
        // ============================

        /// <summary>Buyer tạo tranh chấp cho đơn hàng của mình.</summary>
        Task<DisputeDetailDto> CreateDisputeAsync(int buyerId, CreateDisputeRequestDto request);

        /// <summary>Buyer phản hồi: tiếp tục đợi hoặc yêu cầu hoàn tiền (INR).</summary>
        Task<bool> BuyerRespondAsync(int disputeId, int buyerId, BuyerDisputeChoice choice);

        /// <summary>Buyer leo thang lên Admin sau 3 ngày Seller không giải quyết.</summary>
        Task<bool> EscalateToAdminAsync(int disputeId, int buyerId);

        /// <summary>Buyer chọn chấp nhận hoặc tiếp tục tranh chấp sau khi Admin đưa ra quyết định.</summary>
        Task<bool> BuyerChooseEscalationAsync(int disputeId, int buyerId, BuyerEscalationChoice choice, string? note);

        // ============================
        // SELLER ACTIONS
        // ============================

        /// <summary>Seller cung cấp thông tin tracking (INR, trong vòng 3 ngày).</summary>
        Task<bool> SellerProvideTrackingAsync(int disputeId, int sellerId, SellerProvideTrackingDto dto);

        /// <summary>Seller gửi sản phẩm thay thế (INR).</summary>
        Task<bool> SellerSendReplacementAsync(int disputeId, int sellerId, string? note);

        /// <summary>Seller liên hệ trực tiếp buyer bằng ghi chú (INR).</summary>
        Task<bool> SellerContactBuyerAsync(int disputeId, int sellerId, string message);

        /// <summary>Buyer liên hệ trực tiếp seller bằng ghi chú.</summary>
        Task<bool> BuyerContactSellerAsync(int disputeId, int buyerId, string message);

        /// <summary>Seller phản hồi yêu cầu hoàn tiền (INAD): từ chối, khấu trừ, hoặc chấp nhận.</summary>
        Task<bool> SellerRefundResponseAsync(int disputeId, int sellerId, SellerRefundResponseDto dto);

        // ============================
        // SYSTEM / SHARED ACTIONS
        // ============================

        /// <summary>Đóng case trả hàng nếu Buyer không trả hàng trong 15 ngày.</summary>
        Task<bool> CloseReturnRequestAsync(int disputeId, int performedById);

        /// <summary>Thêm bằng chứng vào tranh chấp (Buyer, Seller, Admin đều dùng được).</summary>
        Task<bool> AddEvidenceAsync(int disputeId, int userId, AddEvidenceRequestDto request);

        /// <summary>Hủy tranh chấp (chỉ người tạo mới được hủy).</summary>
        Task<bool> CancelDisputeAsync(int disputeId, int userId);

        /// <summary>Lấy danh sách tranh chấp của người dùng.</summary>
        Task<IEnumerable<DisputeDetailDto>> GetMyDisputesAsync(int userId);

        /// <summary>Lấy chi tiết một tranh chấp.</summary>
        Task<DisputeDetailDto> GetDisputeDetailAsync(int disputeId, int userId);

        /// <summary>Lấy lịch sử log của một tranh chấp.</summary>
        Task<IEnumerable<DisputeLogDto>> GetDisputeLogsAsync(int disputeId);

        // ============================
        // ADMIN ACTIONS
        // ============================

        /// <summary>Admin xem tất cả tranh chấp.</summary>
        Task<IEnumerable<DisputeDetailDto>> GetAllDisputesAsync();

        /// <summary>Admin nhận xử lý tranh chấp (Pending → Processing).</summary>
        Task<bool> TakeDisputeAsync(int disputeId, int adminId);

        /// <summary>Admin yêu cầu thêm bằng chứng.</summary>
        Task<bool> RequestMoreEvidenceAsync(int disputeId, int adminId, string note, DisputeRecipient targetUser);

        /// <summary>Admin duyệt tranh chấp (Resolved) và thông báo buyer có thể chọn tiếp.</summary>
        Task<bool> ApproveDisputeAsync(int disputeId, int adminId, string decision);

        /// <summary>Admin từ chối tranh chấp.</summary>
        Task<bool> RejectDisputeAsync(int disputeId, int adminId, string decision);

        /// <summary>Admin xem xét kháng cáo.</summary>
        Task<bool> ReviewAppealAsync(int disputeId, int adminId);

        /// <summary>Admin duyệt kháng cáo.</summary>
        Task<bool> ApproveAppealAsync(int disputeId, int adminId, string decision);

        /// <summary>Admin từ chối kháng cáo.</summary>
        Task<bool> RejectAppealAsync(int disputeId, int adminId, string decision);

        /// <summary>Admin thực hiện hành động đơn hàng sau khi xử lý tranh chấp.</summary>
        Task<bool> HandleDisputeOrderActionAsync(int disputeId, int adminId, DisputeOrderAction action, string? note = null);
    }
}
