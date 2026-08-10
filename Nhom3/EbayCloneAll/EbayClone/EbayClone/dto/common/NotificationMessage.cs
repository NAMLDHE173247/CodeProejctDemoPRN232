namespace EbayClone.dto.common
{
    public class NotificationMessage
    {
        public System.Collections.Generic.List<int> TargetUserIds { get; set; } = new System.Collections.Generic.List<int>();
        public string Title { get; set; }
        public string Content { get; set; }
        public bool SendEmail { get; set; }
    }
}
