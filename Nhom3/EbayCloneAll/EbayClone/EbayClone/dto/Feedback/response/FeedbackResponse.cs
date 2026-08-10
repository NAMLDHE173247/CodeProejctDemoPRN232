namespace EbayClone.dto.Feedback.response
{
    public class FeedbackResponse
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public int Rating { get; set; }
        public EbayClone.Constants.FeedbackTopic? Topic { get; set; }
        public string? Comment { get; set; }
        public string? UserAgent { get; set; }
        public string? IpAddress { get; set; }
        public DateTime CreatedAtUtc { get; set; }
    }
}
