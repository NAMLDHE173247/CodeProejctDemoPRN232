using System.Collections.Generic;
using System.Threading.Tasks;
using EbayClone.dto.AccountApproval.Request;
using EbayClone.dto.AccountApproval.Response;

namespace EbayClone.Services.Interface
{
    public interface IAccountApprovalService
    {
        Task<PendingAccountResponse> ValidateAndRegisterAsync(RegisterWithApprovalRequest req);
        Task BulkApproveAsync(BulkApprovalRequest req, int adminId);
        Task BulkRejectAsync(BulkApprovalRequest req, int adminId);
        Task<List<PendingAccountResponse>> GetAccountsByStatusAsync(int? status, int page, int pageSize);
        Task UnrejectAccountAsync(int userId, int adminId);
        Task MarkNeedMoreInfoAsync(int userId, int adminId);
        Task AutoApproveEligibleAccountsAsync();
    }
}
