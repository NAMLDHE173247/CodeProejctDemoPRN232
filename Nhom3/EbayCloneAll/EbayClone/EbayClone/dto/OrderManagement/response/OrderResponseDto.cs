namespace EbayClone.dto.OrderManagement.response
{
    public class OrderResponseDto
    {
        public int Id { get; set; }

        public DateTime OrderDate { get; set; }

        public decimal Amount { get; set; }

        public decimal ShipPrice { get; set; }

        public decimal Discount { get; set; }

        public decimal Total { get; set; }

        public int Status { get; set; }

        public string SellerName { get; set; }

        public string BuyerName { get; set; }

        public int TotalItems { get; set; }

        public DateTime CreateAt { get; set; }
        public decimal? CommissionFee { get; set; }

        public string DetailLink { get; set; }

        public int? DisputeId { get; set; }
    }
}
