using System.ComponentModel.DataAnnotations;

namespace EbayClone.Model
{
    public enum AuctionStatus
    {
        Scheduled = 0,
        Active = 1,
        Ended = 2,
        Cancelled = 3,
        Completed = 4,
        PaymentPending = 5
    }
}
