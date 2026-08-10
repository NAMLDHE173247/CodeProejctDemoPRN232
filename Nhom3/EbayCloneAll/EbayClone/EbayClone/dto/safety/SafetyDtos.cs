namespace EbayClone.dto.safety
{
    public class SellerAlertDto
    {
        public int Id { get; set; }
        public int Severity { get; set; }
        public string Type { get; set; }
        public string Title { get; set; }
        public string Message { get; set; }
        public bool IsRead { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SellerCaseDto
    {
        public int Id { get; set; }
        public int SellerId { get; set; }
        public string SellerName { get; set; }
        public string Status { get; set; }
        public int Severity { get; set; }
        public string Category { get; set; }
        public string Summary { get; set; }
        public string? EvidenceJson { get; set; }
        public string? RecommendedAction { get; set; }
        public bool HasAppeal { get; set; }
        public int AppealStep { get; set; }
        public string? AppealText { get; set; }
        public string? InquiryJson { get; set; }
        public string? ResponseJson { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class AdminReviewCaseRequest
    {
        public string Action { get; set; } // WARN / RESTRICT / SUSPEND / BAN / CLOSE / REJECT
        public string? AdminNote { get; set; }
    }

    public class SellerAppealRequest
    {
        public string AppealText { get; set; }
    }

    public class AdminInquiryRequest
    {
        public string InquiryJson { get; set; }
    }

    public class SellerResponseRequest
    {
        public string ResponseJson { get; set; }
    }
}