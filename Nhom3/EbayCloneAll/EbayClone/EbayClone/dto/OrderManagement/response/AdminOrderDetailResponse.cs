using System.Collections.Generic;
using System;

namespace EbayClone.dto.OrderManagement.response
{
    public class AdminOrderDetailResponse
    {
        public int OrderId { get; set; }
        public int Status { get; set; }
        public DateTime OrderDate { get; set; }
        public string BuyerName { get; set; }
        public string BuyerEmail { get; set; }
        
        // Shipping Info
        public string CarrierName { get; set; }
        public string TrackingNumber { get; set; }
        public string ShippingAddress { get; set; }
        public string RecipientName { get; set; }
        public string RecipientPhone { get; set; }

        // Store Info
        public string StoreName { get; set; }
        public string SellerEmail { get; set; }

        // Items
        public List<AdminOrderItemDetailDto> Items { get; set; }

        // Payment Summary
        public decimal TotalPayment { get; set; }
        public decimal ShippingFee { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal SubTotal { get; set; }
        public decimal? CommissionFee { get; set; }
    }

    public class AdminOrderItemDetailDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; }
        public string ProductImage { get; set; }
        public string VariantName { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public string ProductDetailLink { get; set; }
    }
}
