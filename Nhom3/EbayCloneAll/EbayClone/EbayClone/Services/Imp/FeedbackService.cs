using EbayClone.dto.common;
using EbayClone.dto.feedback;
using EbayClone.dto.Feedback.request;
using EbayClone.dto.Feedback.response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace EbayClone.Services
{
    public class FeedbackService : IFeedbackService
    {
        private readonly SQLServerDBContext _db;

        public FeedbackService(SQLServerDBContext db)
        {
            _db = db;
        }

        public async Task<FeedbackResponse> CreateAsync(CreateFeedbackRequest req, string? userAgent, string? ip)
        {
            var feedback = new Feedback
            {
                UserId = req.UserId,
                Rating = req.Rating,
                Topic = req.Topic,
                Comment = req.Comment?.Trim(),
                UserAgent = userAgent,
                IpAddress = ip
            };

            _db.Feedbacks.Add(feedback);
            await _db.SaveChangesAsync();

            return FeedbackMapper.ToResponse(feedback);
        }

        public async Task<PagedResult<FeedbackResponse>> GetListAsync(FeedbackQuery query)
        {
            var q = _db.Feedbacks.AsNoTracking().AsQueryable();

            if (query.Rating.HasValue)
                q = q.Where(x => x.Rating == query.Rating.Value);

            if (query.Topic.HasValue)
                q = q.Where(x => x.Topic == query.Topic.Value);

            q = q.OrderByDescending(x => x.CreatedAtUtc);

            var total = await q.LongCountAsync();

            var page = query.Page < 1 ? 1 : query.Page;
            var pageSize = query.PageSize <= 0 ? 10 : (query.PageSize > 100 ? 100 : query.PageSize);

            var items = await q.Skip((page - 1) * pageSize)
                               .Take(pageSize)
                               .ToListAsync();

            return new PagedResult<FeedbackResponse>
            {
                Page = page,
                PageSize = pageSize,
                TotalItems = total,
                TotalPages = (int)Math.Ceiling(total * 1.0 / pageSize),
                Items = items.Select(FeedbackMapper.ToResponse).ToList()
            };
        }

        public async Task<FeedbackStatsResponse> GetStatsAsync()
        {
            var q = _db.Feedbacks.AsNoTracking();

            var total = await q.LongCountAsync();
            var avg = total == 0 ? 0 : await q.AverageAsync(x => (double)x.Rating);

            var grouped = await q.GroupBy(x => x.Rating)
                                 .Select(g => new { Rating = g.Key, Count = g.LongCount() })
                                 .ToListAsync();

            long GetStar(int star) => grouped.FirstOrDefault(x => x.Rating == star)?.Count ?? 0;

            return new FeedbackStatsResponse
            {
                TotalReviews = total,
                AverageRating = Math.Round(avg, 2),
                Star1 = GetStar(1),
                Star2 = GetStar(2),
                Star3 = GetStar(3),
                Star4 = GetStar(4),
                Star5 = GetStar(5)
            };
        }
    }
}
