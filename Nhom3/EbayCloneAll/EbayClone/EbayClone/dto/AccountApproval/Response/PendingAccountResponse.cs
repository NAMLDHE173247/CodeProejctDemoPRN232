using System;

namespace EbayClone.dto.AccountApproval.Response
{
    public class PendingAccountResponse
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Email { get; set; }
        public string Role { get; set; }
        public int RiskScore { get; set; }
        public int Status { get; set; }
        public string StatusName { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public DateTime? RejectedAt { get; set; }
        public string? RejectReason { get; set; }

        // Associated Info
        public IdentityInfoDto? Identity { get; set; }
        public TaxInfoDto? Tax { get; set; }
        public bool HasDocument { get; set; }
        public bool BankVerified { get; set; }
    }

    public class IdentityInfoDto
    {
        public string FullName { get; set; }
        public DateTime DOB { get; set; }
        public string Address { get; set; }
        public string Country { get; set; }
    }

    public class TaxInfoDto
    {
        public string TaxNumber { get; set; }
        public string TaxType { get; set; }
    }
}
