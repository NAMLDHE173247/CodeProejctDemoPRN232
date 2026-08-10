using EbayClone.dto.Feedback.response;
using EbayClone.Model;

namespace EbayClone.Mapper
{
    public static class FeedbackMapper
    {
        public static FeedbackResponse ToResponse(Feedback f) => new FeedbackResponse
        {
            Id = f.Id,
            UserId = f.UserId,
            Rating = f.Rating,
            Topic = f.Topic,
            Comment = f.Comment,
            UserAgent = f.UserAgent,
            IpAddress = f.IpAddress,
            CreatedAtUtc = f.CreatedAtUtc
        };
    }
}
