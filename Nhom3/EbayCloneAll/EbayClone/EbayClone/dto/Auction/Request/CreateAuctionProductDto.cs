using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.Auction.Request
{
    public class CreateAuctionProductDto
    {
        [Required][MaxLength(200)] 
        public string Name { get; set; }
        
        public string? Description { get; set; }
        public string? Tags { get; set; }
        
        [Required] 
        public int CategoryId { get; set; }
        
        [Required] 
        public int StoreId { get; set; }
        
        [Required] 
        public int BranchId { get; set; }
        
        public string? Images { get; set; }
        
        public double Weight { get; set; }
    }
}
