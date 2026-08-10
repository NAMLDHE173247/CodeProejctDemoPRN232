namespace EbayClone.dto.Feedback.response
{
    public class FeedbackStatsResponse
    {
        public long TotalReviews { get; set; }
        public double AverageRating { get; set; }

        public long Star1 { get; set; }
        public long Star2 { get; set; }
        public long Star3 { get; set; }
        public long Star4 { get; set; }
        public long Star5 { get; set; }
    }
}
