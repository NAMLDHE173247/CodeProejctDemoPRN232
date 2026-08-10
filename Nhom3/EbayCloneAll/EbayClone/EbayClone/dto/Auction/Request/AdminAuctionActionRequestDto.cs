using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.Auction.Request
{
    public class AdminAuctionActionRequestDto
    {
        [Required]
        public string Reason { get; set; }
    }
}
