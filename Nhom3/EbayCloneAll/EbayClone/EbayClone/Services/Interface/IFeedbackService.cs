using EbayClone.dto.common;
using EbayClone.dto.feedback;
using EbayClone.dto.Feedback.request;
using EbayClone.dto.Feedback.response;

namespace EbayClone.Services.Interface
{
    public interface IFeedbackService
    {
        Task<FeedbackResponse> CreateAsync(CreateFeedbackRequest req, string? userAgent, string? ip);
        Task<PagedResult<FeedbackResponse>> GetListAsync(FeedbackQuery query);
        Task<FeedbackStatsResponse> GetStatsAsync();
    }
}
