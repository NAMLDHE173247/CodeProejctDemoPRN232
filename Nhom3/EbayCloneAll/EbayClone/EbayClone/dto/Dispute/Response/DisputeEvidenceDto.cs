using System;

namespace EbayClone.dto.Dispute.Response
{
    public class DisputeEvidenceDto
    {
        public int Id { get; set; }
        public string FileUrl { get; set; }
        public string FileType { get; set; }
        public DateTime UploadedAt { get; set; }
        public int UploadedById { get; set; }
        public string UploadedByName { get; set; } // Map from User.Username or FullName if available
    }
}
