using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    public class BankAccounts
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [MaxLength(100)] public string? BankName { get; set; }
        [MaxLength(50)]  public string? AccountNumber { get; set; }
        [MaxLength(150)] public string? AccountHolderName { get; set; }

        public bool IsVerified { get; set; } = false;

        public decimal? VerifyCode1 { get; set; }
        public decimal? VerifyCode2 { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        [ForeignKey("UserId")]
        public User User { get; set; }
    }
}
