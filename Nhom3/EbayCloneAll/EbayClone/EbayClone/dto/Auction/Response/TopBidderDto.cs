namespace EbayClone.dto.Auction.Response
{
    public class TopBidderDto
    {
        public int UserId { get; set; }
        public string UserName { get; set; }
        public decimal HighestBid { get; set; }
    }
}
