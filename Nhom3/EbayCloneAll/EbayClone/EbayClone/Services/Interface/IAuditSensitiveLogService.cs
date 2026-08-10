using EbayClone.DTO.Response;

namespace EbayClone.Services.Inf
{
    public interface IAuditSensitiveLogService
    {
        Task<List<AuditSensitiveFieldResponse>> GetRawByAuditLogIdAsync(Guid auditLogId);
    }
}