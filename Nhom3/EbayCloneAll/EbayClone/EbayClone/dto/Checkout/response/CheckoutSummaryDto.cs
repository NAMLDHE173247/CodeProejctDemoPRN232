using System.Collections.Generic;

namespace EbayClone.dto.Checkout.response
{
    public class CheckoutSummaryDto
    {
        public List<CheckoutStoreSummaryDto> Stores { get; set; } = new List<CheckoutStoreSummaryDto>();
        public decimal GrandTotal { get; set; }
    }

    public class CheckoutStoreSummaryDto
    {
        public int StoreId { get; set; }
        public string StoreName { get; set; }
        public List<CheckoutItemSummaryDto> Items { get; set; } = new List<CheckoutItemSummaryDto>();
        public decimal Subtotal { get; set; }
        public decimal ShippingFee { get; set; }
        public decimal Discount { get; set; }
        public decimal Total { get; set; }
    }

    public class CheckoutItemSummaryDto
    {
        public int ProductId { get; set; }
        public int ProductVariantId { get; set; }
        public string ProductName { get; set; }
        public string VariantName { get; set; }
        public string Image { get; set; }
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
        public decimal Subtotal { get; set; }
    }
}
