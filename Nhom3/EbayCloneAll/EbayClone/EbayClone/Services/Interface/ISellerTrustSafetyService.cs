using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface ISellerTrustSafetyService
    {
        Task<SellerRiskSnapshot> EvaluateSellerAsync(int sellerId, int windowDays = 30);
        Task<int> RunAutoScanAsync(int windowDays = 30);

        Task<List<SellerAlert>> GetSellerAlertsAsync(int sellerId, bool onlyUnread = false);
        Task MarkAlertReadAsync(int sellerId, int alertId);
        Task<List<SellerEnforcementCase>> GetSellerCasesAsync(int sellerId);

        Task<List<SellerEnforcementCase>> AdminGetCasesAsync(string status = "Open", int page = 1, int pageSize = 20);
        Task<SellerEnforcementCase> AdminGetCaseDetailAsync(int caseId);
        Task<SellerEnforcementCase> GetActiveCaseBySellerAsync(int sellerId);
        Task AdminReviewCaseAsync(int caseId, int adminId, string action, string? adminNote);
        
        Task SellerInitiateAppealAsync(int sellerId, int caseId, string appealText);
        Task AdminSendInquiryAsync(int caseId, int adminId, string inquiryJson);
        Task SellerSubmitInquiryResponseAsync(int sellerId, int caseId, string responseJson);

        // Manual Admin Actions
        Task AdminRestrictUserAsync(int userId, string reason, int adminId);
        Task AdminSuspendUserAsync(int userId, string reason, int adminId);
        Task AdminActivateUserAsync(int userId, int adminId);

        // Worker Actions (automatic, no admin ID needed)
        Task SuspendUserAsync(int userId, string reason);
    }
}