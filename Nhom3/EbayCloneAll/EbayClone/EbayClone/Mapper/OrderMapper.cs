using EbayClone.dto.OrderManagement.response;
using EbayClone.Model;
using EbayClone.Enums;
using System;
using System.Collections.Generic;
using System.Linq;

namespace EbayClone.Mapper
{
    public class OrderMapper
    {
        private static readonly string LinkOrderBasic = "api/orders/";

        public static OrderResponseDto ToOrderResponseDto(Order order)
        {
            if (order == null) return null;
            return new OrderResponseDto
            {
                Id = order.Id,
                OrderDate = order.Date,
                Amount = order.Amount,
                ShipPrice = order.Shipprice,
                Discount = order.Discout,
                Total = order.Total,
                Status = order.Status,
                SellerName = order.Seller?.Name ?? string.Empty,
                BuyerName = order.Buyer?.Name ?? string.Empty,
                //TotalItems = order.OrderItems?.Sum(i => i.Quantity) ?? 0,
                CreateAt = order.CreateAt,
                TotalItems = order.OrderItems?.Count ?? 0,
                CommissionFee = order.CommissionFee ?? 0.05m,
                DetailLink = LinkOrderBasic + order.Id
            };
        }

        public static OrderConfirmDetailResponse ToConfirmDetailResponse(Order order, List<OrderItem> orderItems)
        {
            if (order == null) return null;

            // Get store info from items if available
            var firstProduct = orderItems?.FirstOrDefault()?.Product;
            var firstStore = firstProduct?.Store;

            var response = new OrderConfirmDetailResponse
            {
                OrderId = order.Id,
                Status = order.Status,
                TotalPayment = order.Total,
                ShippingFee = order.Shipprice,
                DiscountAmount = order.Discout,
                SubTotal = order.Amount,
                StoreName = firstStore?.Name ?? order.Seller?.Name ?? "Unknown Store",
                IsOfficialStore = firstStore?.isOfficial ?? false,
                ReturnDeadline = order.Date.AddDays(15).ToString("dd-MM-yyyy"),
                EstimatedShipDate = order.EstimatedShipDate,
                ActualShipDate = order.ActualShipDate,
                EstimatedArrivalDate = order.EstimatedArrivalDate,
                ActualArrivalDate = order.ActualArrivalDate
            };

            // Mapping Items
            if (orderItems != null)
            {
                response.Items = orderItems.Select(ToOrderItemDetailDto).ToList();

                // Mapping Shipping from the first item
                var firstShipping = orderItems.FirstOrDefault()?.ShippingInfor;
                if (firstShipping != null)
                {
                    response.CarrierName = firstShipping.Carrier;
                    response.TrackingNumber = firstShipping.TrackingNumber;
                    // status based on order status
                    response.LastStatusDescription = order.Status >= (int)OrderStatus.Deliveried ? "Giao hàng thành công" : "Đang giao hàng";
                    response.LastStatusTime = firstShipping.ArrivalDate ?? firstShipping.EstimatedArrival;
                }
            }

            // Addressing details parsing (Name|Phone|Address)
            var addrParts = order.Address?.Split('|');
            if (addrParts != null && addrParts.Length >= 3)
            {
                response.RecipientName = addrParts[0].Trim();
                response.RecipientPhone = addrParts[1].Trim();
                response.FullAddress = addrParts[2].Trim();
            }
            else
            {
                response.RecipientName = order.Buyer?.Name;
                response.RecipientPhone = ""; 
                response.FullAddress = order.Address;
            }

            // Banner & Action logic based on Status
            if (order.Status == (int)OrderStatus.Completed)
            {
                response.StatusBannerTitle = "Đơn hàng đã hoàn thành";
                response.StatusBannerDescription = "Cảm ơn bạn đã xác nhận đã nhận hàng!";
                response.CanRate = true;
                response.CanReturn = false;
            }
            else if (order.Status == (int)OrderStatus.Disputed)
            {
                response.StatusBannerTitle = "Đang xử lý khiếu nại";
                response.StatusBannerDescription = "Đơn hàng đang trong quá trình khiếu nại. Vui lòng chờ quản trị viên xử lý.";
                response.CanRate = false;
                response.CanReturn = false;
            }
            else if (order.Status == (int)OrderStatus.PendingPayment)
            {
                response.StatusBannerTitle = "Chờ thanh toán";
                response.StatusBannerDescription = "Vui lòng hoàn tất thanh toán để đơn hàng được xử lý.";
                response.CanRate = false;
                response.CanReturn = true;
            }
            else if (order.Status == (int)OrderStatus.AwaitingConfirm)
            {
                response.StatusBannerTitle = "Chờ xác nhận";
                response.StatusBannerDescription = "Người bán đang xác nhận đơn hàng của bạn.";
                response.CanRate = false;
                response.CanReturn = true;
            }
            else if (order.Status == (int)OrderStatus.GoodPreparation)
            {
                response.StatusBannerTitle = "Đang chuẩn bị hàng";
                response.StatusBannerDescription = "Người bán đang đóng gói và chuẩn bị gửi hàng.";
                response.CanRate = false;
                response.CanReturn = true;
            }
            else if (order.Status == (int)OrderStatus.Shipped)
            {
                response.StatusBannerTitle = "Đang giao hàng";
                response.StatusBannerDescription = "Đơn hàng của bạn đang trên đường đến.";
                response.CanRate = false;
                response.CanReturn = true;
            }
            else if (order.Status == (int)OrderStatus.Deliveried)
            {
                response.StatusBannerTitle = "Đã giao đến";
                response.StatusBannerDescription = "Đơn hàng đã được giao đến bạn. Vui lòng xác nhận nếu đã nhận đủ hàng.";
                response.CanRate = false;
                response.CanReturn = true;
            }
            else
            {
                response.StatusBannerTitle = "Đang xử lý";
                response.StatusBannerDescription = "Cập nhật trạng thái đơn hàng của bạn.";
                response.CanRate = false;
                response.CanReturn = true;
            }

            return response;
        }

        public static OrderItemDetailDto ToOrderItemDetailDto(OrderItem item)
        {
            if (item == null) return null;
            return new OrderItemDetailDto
            {
                ProductId = item.ProductId,
                ProductName = item.Product?.Name ?? "Unknown",
                ProductImage = item.Product?.Images?.Split(',').FirstOrDefault() ?? "",
                VariantName = item.ProductVariant?.Name ?? "Default",
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice,
                UnitPriceRoot = item.UnitPriceRoot,
                ProductDetailLink = $"/products/{item.ProductId}"
            };
        }
    }
}
