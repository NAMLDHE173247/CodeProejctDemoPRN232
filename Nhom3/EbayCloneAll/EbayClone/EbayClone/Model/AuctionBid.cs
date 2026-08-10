using EbayClone.dto.Attributes;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace EbayClone.Model
{
    [AuditTrack(true)]
    public class AuctionBid
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int AuctionId { get; set; }

        [ValidateNever]
        [JsonIgnore]
        public Auction Auction { get; set; }

        [Required]
        public int UserId { get; set; }

        [ValidateNever]
        [JsonIgnore]
        public User User { get; set; }

        [Required]
        [Column(TypeName = "decimal(18,2)")]
        public decimal BidAmount { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal? MaxBidAmount { get; set; } // Used for Proxy/Auto Bidding

        public DateTime BidTime { get; set; } = DateTime.UtcNow;
    }
}
