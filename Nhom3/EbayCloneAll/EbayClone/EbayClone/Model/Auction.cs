using EbayClone.dto.Attributes;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace EbayClone.Model
{
    [AuditTrack(true)]
    public class Auction
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int ProductId { get; set; }

        [ValidateNever]
        [JsonIgnore]
        public Product Product { get; set; }

        [Required]
        [Column(TypeName = "decimal(18,2)")]
        public decimal StartPrice { get; set; }

        [Required]
        [Column(TypeName = "decimal(18,2)")]
        public decimal CurrentPrice { get; set; }

        [Required]
        [Column(TypeName = "decimal(18,2)")]
        public decimal StepPrice { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        public int? WinnerId { get; set; }

        [ForeignKey("WinnerId")]
        [ValidateNever]
        [JsonIgnore]
        public User? Winner { get; set; }

        [Required]
        public AuctionStatus Status { get; set; } = AuctionStatus.Scheduled;

        [Timestamp]
        public byte[] RowVersion { get; set; }

        public ICollection<AuctionBid> Bids { get; set; }
    }
}
