using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.Auction.Request
{
    public class CreateAuctionRequestDto
    {
        [Required]
        public CreateAuctionProductDto Product { get; set; }

        [Required]
        public decimal StartPrice { get; set; }
        
        [Required]
        public decimal StepPrice { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }
    }
}
