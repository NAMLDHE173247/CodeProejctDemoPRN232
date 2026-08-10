namespace EbayClone.dto.Attributes
{
    [AttributeUsage(AttributeTargets.Class)]
    public class AuditTrackAttribute : Attribute
    {
        public bool AllowRevert { get; set; }

        public AuditTrackAttribute(bool allowRevert = false)
        {
            AllowRevert = allowRevert;
        }
    }
}