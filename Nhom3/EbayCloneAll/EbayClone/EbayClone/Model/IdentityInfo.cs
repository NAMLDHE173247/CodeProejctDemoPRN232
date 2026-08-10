using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    public class IdentityInfo
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [MaxLength(150)] public string? FullName { get; set; }
        public DateTime? DOB { get; set; }
        [MaxLength(255)] public string? Address { get; set; }
        [MaxLength(100)] public string? Country { get; set; }

        public bool IsVerified { get; set; } = false;

        [ForeignKey("UserId")]
        public User User { get; set; }
    }
}
