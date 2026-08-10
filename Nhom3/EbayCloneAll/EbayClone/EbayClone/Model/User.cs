using EbayClone.dto.Attributes;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EbayClone.Model
{
    [AuditTrack]
    public class User
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }
        [Required, MaxLength(100)] public string Name { get; set; }

        [AuditSensitive(AuditMaskType.Email)][Required, MaxLength(200)] public string Email { get; set; }
        [AuditSensitive(RedactFully = true)][Required] public string Password { get; set; }
        [Required, MaxLength(50)] public string Role { get; set; }
        public string AvatarUrl { get; set; } = string.Empty;
        [Required] public int Status { get; set; }
        public bool isTracking { get; set; }
        public string? TwoFactorSecret { get; set; }
        public bool IsTwoFactorEnabled { get; set; }

        // === Approval fields ===
        public int RiskScore { get; set; } = 0;
        public DateTime? ApprovedAt { get; set; }
        public int? ApprovedBy { get; set; }
        public DateTime? RejectedAt { get; set; }
        public int? RejectedBy { get; set; }
        [MaxLength(255)] public string? RejectReason { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public List<Store> Stores { get; set; } = new();

        // Navigation
        public IdentityInfo? IdentityInfo { get; set; }
        public List<Documents> Documents { get; set; } = new();
        public List<BankAccounts> BankAccounts { get; set; } = new();
        public TaxInfo? TaxInfo { get; set; }
        public string? PhoneNumber { get; set; }
        
    }
}
