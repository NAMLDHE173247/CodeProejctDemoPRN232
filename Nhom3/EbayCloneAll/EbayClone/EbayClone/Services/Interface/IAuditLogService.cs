using EbayClone.Models;

public interface IAuditLogService
{
    Task PushLogAsync(AuditLogQueueItem item);
}