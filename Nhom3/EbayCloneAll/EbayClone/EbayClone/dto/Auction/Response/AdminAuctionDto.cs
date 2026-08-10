namespace EbayClone.dto.Auction.Response
{
    public class AdminAuctionDto
    {
        public int Id { get; set; }
        public string ProductName { get; set; }
        public string ThumbnailImage { get; set; }
        public string SellerName { get; set; }
        public int SellerId { get; set; }
        public string CategoryName { get; set; }
        public decimal StartPrice { get; set; }
        public decimal CurrentPrice { get; set; }
        public int BidCount { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public string Status { get; set; }
        public bool IsApproved { get; set; }
        public bool IsSuspicious { get; set; }
    }
}
