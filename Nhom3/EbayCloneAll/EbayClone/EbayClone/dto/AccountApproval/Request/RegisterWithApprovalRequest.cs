using System;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.AccountApproval.Request
{
    public class RegisterWithApprovalRequest
    {
        [Required, MaxLength(100)] public string Name { get; set; }
        [Required, EmailAddress, MaxLength(200)] public string Email { get; set; }
        [Required] public string Password { get; set; }
        [Required, MaxLength(50)] public string Role { get; set; }

        // IdentityInfo
        [Required, MaxLength(150)] public string FullName { get; set; }
        [Required] public DateTime DOB { get; set; }
        [Required, MaxLength(255)] public string Address { get; set; }
        [Required, MaxLength(100)] public string Country { get; set; }

        // Documents
        public string? DocumentBase64 { get; set; }
        public string? DocumentExtension { get; set; }

        // TaxInfo
        [Required, MaxLength(50)] public string TaxNumber { get; set; }
        [Required, MaxLength(20)] public string TaxType { get; set; } // SSN or EIN

        // BankAccounts
        [Required, MaxLength(100)] public string BankName { get; set; }
        [Required, MaxLength(50)] public string AccountNumber { get; set; }
        [Required, MaxLength(150)] public string AccountHolderName { get; set; }
    }
}
