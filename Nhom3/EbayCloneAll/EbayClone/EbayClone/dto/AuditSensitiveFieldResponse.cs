namespace EbayClone.DTO.Response
{
    public class AuditSensitiveFieldResponse
    {
        public Guid AuditLogId { get; set; }
        public string FieldName { get; set; }
        public string StorageMode { get; set; }
        public string? OldValueRaw { get; set; }
        public string? NewValueRaw { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}