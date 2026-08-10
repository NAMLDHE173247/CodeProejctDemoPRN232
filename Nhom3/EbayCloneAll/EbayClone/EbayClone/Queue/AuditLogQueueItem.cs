namespace EbayClone.Models
{
    public class AuditLogQueueItem
    {
        public AuditLog AuditLog { get; set; }
        public List<AuditLogSensitiveData> SensitiveData { get; set; } = new();
    }
}