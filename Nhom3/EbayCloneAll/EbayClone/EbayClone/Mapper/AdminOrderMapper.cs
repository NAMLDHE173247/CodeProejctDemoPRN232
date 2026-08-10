using System.Collections.Generic;
using System.Linq;
using EbayClone.Model;
using EbayClone.dto.OrderManagement.response;

namespace EbayClone.Mapper
{
    public static class AdminOrderMapper
    {
        public static AdminOrderDetailResponse ToAdminOrderDetailResponse(Order order, List<OrderItem> orderItems)
        {
            if (order == null) return null;

            var firstProduct = orderItems?.FirstOrDefault()?.Product;
            var firstStore = firstProduct?.Store;

            var response = new AdminOrderDetailResponse
            {
                OrderId = order.Id,
                Status = order.Status,
                TotalPayment = order.Total,
                ShippingFee = order.Shipprice,
                DiscountAmount = order.Discout,
                SubTotal = order.Amount,
                OrderDate = order.Date,
                BuyerName = order.Buyer?.Name ?? "N/A",
                BuyerEmail = order.Buyer?.Email ?? "N/A",
                ShippingAddress = order.Address,
                RecipientName = order.Buyer?.Name ?? "N/A", // Fallback to buyer name as model lacks separate recipient field
                RecipientPhone = "N/A", // Model lacks recipient phone
                StoreName = firstStore?.Name ?? order.Seller?.Name ?? "Unknown Store",
                SellerEmail = order.Seller?.Email ?? "N/A",
                CommissionFee = order.CommissionFee ?? 0.05m,
                CarrierName = orderItems?.FirstOrDefault()?.ShippingInfor?.Carrier ?? "N/A",
                TrackingNumber = orderItems?.FirstOrDefault()?.ShippingInfor?.TrackingNumber ?? "N/A",
            };

            if (orderItems != null)
            {
                response.Items = orderItems.Select(item => new AdminOrderItemDetailDto
                {
                    ProductId = item.ProductId,
                    ProductName = item.Product?.Name ?? "Unknown",
                    ProductImage = item.Product?.Images?.Split(',').FirstOrDefault() ?? "",
                    VariantName = item.ProductVariant?.Name ?? "Default",
                    Quantity = item.Quantity,
                    UnitPrice = item.UnitPrice,
                    ProductDetailLink = $"/products/{item.ProductId}"
                }).ToList();
            }

            return response;
        }
    }
}
