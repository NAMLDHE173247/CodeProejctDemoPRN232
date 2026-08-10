namespace EbayClone.dto.Auction.Response
{
    public class AuctionResponseDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public decimal StartPrice { get; set; }
        public decimal CurrentPrice { get; set; }
        public decimal StepPrice { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public string Status { get; set; }
        public int? WinnerId { get; set; }
    }
}
