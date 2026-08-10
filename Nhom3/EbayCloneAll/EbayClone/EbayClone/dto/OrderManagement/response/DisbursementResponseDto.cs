namespace EbayClone.dto.OrderManagement.response
{
    public class DisbursementResponseDto
    {
        public int OrderId { get; set; }
        public string SellerName { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal CommissionFee { get; set; }
        public decimal ReleasedAmount { get; set; }
        public DateTime? ReleasedDate { get; set; }
    }
}
