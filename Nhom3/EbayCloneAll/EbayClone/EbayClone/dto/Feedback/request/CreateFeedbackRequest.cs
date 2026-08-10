using System;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.feedback
{
    public class CreateFeedbackRequest
    {
        public int? UserId { get; set; } 

        [Range(1, 5)]
        public int Rating { get; set; }

        public EbayClone.Constants.FeedbackTopic? Topic { get; set; }

        [MaxLength(2000)]
        public string? Comment { get; set; }
    }
}
