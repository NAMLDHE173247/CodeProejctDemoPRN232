using EbayClone.DTO.Response;
using EbayClone.Model;
using EbayClone.Services.Inf;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services
{
    public class AuditSensitiveLogService : IAuditSensitiveLogService
    {
        private readonly SQLServerDBContext _context;
        private readonly IAuditDataProtectionService _protector;

        public AuditSensitiveLogService(
            SQLServerDBContext context,
            IAuditDataProtectionService protector)
        {
            _context = context;
            _protector = protector;
        }

        public async Task<List<AuditSensitiveFieldResponse>> GetRawByAuditLogIdAsync(Guid auditLogId)
        {
            var rows = await _context.AuditLogSensitiveDatas
                .Where(x => x.AuditLogId == auditLogId)
                .OrderBy(x => x.FieldName)
                .ToListAsync();

            var result = new List<AuditSensitiveFieldResponse>();

            foreach (var row in rows)
            {
                result.Add(new AuditSensitiveFieldResponse
                {
                    AuditLogId = row.AuditLogId,
                    FieldName = row.FieldName,
                    StorageMode = row.StorageMode,
                    OldValueRaw = ReadValue(row.OldValueProtected, row.StorageMode),
                    NewValueRaw = ReadValue(row.NewValueProtected, row.StorageMode),
                    CreatedAt = row.CreatedAt
                });
            }

            return result;
        }

        private string? ReadValue(string? protectedValue, string storageMode)
        {
            if (string.IsNullOrEmpty(protectedValue))
                return protectedValue;

            if (storageMode == "Redacted")
                return "[REDACTED]";

            try
            {
                return _protector.Unprotect(protectedValue);
            }
            catch
            {
                return "[UNPROTECT_FAILED]";
            }
        }
    }
}