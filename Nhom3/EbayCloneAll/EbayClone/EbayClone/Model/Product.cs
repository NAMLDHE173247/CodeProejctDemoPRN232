using EbayClone.dto.Attributes;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Diagnostics.CodeAnalysis;
using System.Text.Json.Serialization;

namespace EbayClone.Model
{
    [AuditTrack]
    public class Product
    {
        [Key][DatabaseGenerated(DatabaseGeneratedOption.Identity)] public int Id { get; set; }
        [Required][MaxLength(200)] public string Name { get; set; }
        public string? Description { get; set; }
        public string? Tags { get; set; }
        [Required] public int CategoryId { get; set; }
        [ValidateNever][JsonIgnore] public Category Category { get; set; }
        [Required] public int StoreId { get; set; }
        [ValidateNever][JsonIgnore] public Store Store { get; set; }
        public bool IsAuction { get; set; } //dấu giá
        public DateTime? AuctionTime { get; set; }
        public string? Images { get; set; }
        [AllowNull]
        public string? Video { get; set; }
        [Required] public int BranchId { get; set; }
        [ValidateNever][JsonIgnore] public Branch Branch { get; set; }
        [MaxLength(100)] public string? Origin { get; set; }
        [MaxLength(100)] public string? Material { get; set; }
        [MaxLength(20)] public string? Gender { get; set; }
        public int MinOrderQuantity { get; set; }
        public int MaxOrderQuantity { get; set; }
        public int StockQuantity { get; set; }
        public bool HasSizeConversion { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal Price { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal? SalePrice { get; set; }
        public bool HasMultiplePriceRanges { get; set; }
        public double Weight { get; set; }
        [MaxLength(100)] public string? Dimensions { get; set; }
        public bool IsPreOrder { get; set; }
        public int ApprovalStatus { get; set; } // 0 = Pending | 1 = Approved | 2 = Rejected | 3 = Flagged
        public string? RejectReason { get; set; }
        public bool IsVisible { get; set; }
        public ICollection<ReputationAction> ReputationActions { get; set; }
        public virtual ICollection<ProductVariant> ProductVariants { get; set; } = new List<ProductVariant>();
        public virtual ICollection<ProductSearchKeyword> SearchKeywords { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
