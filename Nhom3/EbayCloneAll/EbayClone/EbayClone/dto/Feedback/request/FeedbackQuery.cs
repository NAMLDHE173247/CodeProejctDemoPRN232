using EbayClone.Constants;
namespace EbayClone.dto.Feedback.request
{
    public class FeedbackQuery
    {
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 10;
        public int? Rating { get; set; } 
        public FeedbackTopic? Topic { get; set; }
    }
}
