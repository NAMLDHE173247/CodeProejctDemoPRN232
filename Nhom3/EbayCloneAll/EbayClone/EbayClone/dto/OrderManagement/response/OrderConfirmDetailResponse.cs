using System.Collections.Generic;
using System;

namespace EbayClone.dto.OrderManagement.response
{
    public class OrderConfirmDetailResponse
    {
        public int OrderId { get; set; }
        public int Status { get; set; }
        public string StatusBannerTitle { get; set; }
        public string StatusBannerDescription { get; set; }
        
        // Shipping Info
        public string CarrierName { get; set; }
        public string TrackingNumber { get; set; }
        public string LastStatusDescription { get; set; }
        public DateTime? LastStatusTime { get; set; }

        // Recipient Info
        public string RecipientName { get; set; }
        public string RecipientPhone { get; set; }
        public string FullAddress { get; set; }

        // Store Info
        public string StoreName { get; set; }
        public bool IsOfficialStore { get; set; }

        // Items
        public List<OrderItemDetailDto> Items { get; set; }

        // Payment Summary
        public decimal TotalPayment { get; set; }
        public decimal ShippingFee { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal SubTotal { get; set; }

        // Actions
        public bool CanRate { get; set; }
        public bool CanReturn { get; set; }
        public string ReturnDeadline { get; set; }

        // Additional Dates
        public DateTime? EstimatedShipDate { get; set; }
        public DateTime? ActualShipDate { get; set; }
        public DateTime? EstimatedArrivalDate { get; set; }
        public DateTime? ActualArrivalDate { get; set; }
    }

    public class OrderItemDetailDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; }
        public string ProductImage { get; set; }
        public string VariantName { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal UnitPriceRoot { get; set; }
        public string ProductDetailLink { get; set; }
    }
}
