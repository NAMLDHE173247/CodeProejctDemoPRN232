using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.Auction.Request
{
    public class BidRequestDto
    {
        [Required]
        public int AuctionId { get; set; }

        [Required]
        public decimal BidAmount { get; set; }

        public decimal? MaxBidAmount { get; set; } // Optional proxy bid ceiling
    }
}
