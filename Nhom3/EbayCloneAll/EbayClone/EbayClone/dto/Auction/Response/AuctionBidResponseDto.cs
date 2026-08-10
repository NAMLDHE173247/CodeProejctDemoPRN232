namespace EbayClone.dto.Auction.Response
{
    public class AuctionBidResponseDto
    {
        public int Id { get; set; }
        public int AuctionId { get; set; }
        public int UserId { get; set; }
        public decimal BidAmount { get; set; }
        public decimal? MaxBidAmount { get; set; }
        public DateTime BidTime { get; set; }
    }
}
