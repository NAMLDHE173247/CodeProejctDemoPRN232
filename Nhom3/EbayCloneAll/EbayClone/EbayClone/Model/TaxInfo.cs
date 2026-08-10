using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    public class TaxInfo
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [MaxLength(50)] public string? TaxNumber { get; set; }

        /// <summary>SSN or EIN</summary>
        [MaxLength(20)] public string? TaxType { get; set; }

        public bool IsVerified { get; set; } = false;

        [ForeignKey("UserId")]
        public User User { get; set; }
    }
}
