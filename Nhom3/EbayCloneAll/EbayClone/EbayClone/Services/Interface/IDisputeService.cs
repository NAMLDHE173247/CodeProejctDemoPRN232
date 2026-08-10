using EbayClone.dto.DisputeManagement.request;
using EbayClone.dto.DisputeManagement.response;
using EbayClone.Model;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace EbayClone.Services.Interface
{
    public interface IDisputeService
    {
        Task<DisputeResponse> CreateDispute(CreateDisputeRequest request, int userId);
        Task<List<Dispute>> GetDisputeListAsync();
        Task<bool> RefundDisputeAsync(int disputeId, AdminResolveDisputeRequest request);
        Task<bool> ReleaseDisputeAsync(int disputeId, AdminResolveDisputeRequest request);
        Task<bool> EscalateDisputeAsync(int disputeId);
    }
}
