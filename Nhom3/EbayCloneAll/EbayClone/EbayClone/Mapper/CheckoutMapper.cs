using EbayClone.dto.Checkout.request;
using EbayClone.dto.Checkout.response;
using EbayClone.dto.OrderManagement.response;
using EbayClone.Model;

namespace EbayClone.Mapper
{
    public static class CheckoutMapper
    {
        public static Order ToOrderEntity(this CheckoutRequestDto dto, int buyerId)
        {
            return new Order
            {
                BuyerId = buyerId,
                Status = 2,
                Date = DateTime.UtcNow
            };
        }

        public static CheckoutResponseDto ToCheckoutResponse(
    Order order,
    List<OrderItem> items)
        {
            return new CheckoutResponseDto
            {
                OrderId = order.Id,
                Status = order.Status,
                TotalAmount = items.Sum(i => i.UnitPrice * i.Quantity),
                Items = items.Select(i => new OrderItemResponseDto
                {
                    ProductId = i.Product.Id,
                    ProductName = i.Product.Name,
                    UnitPrice = i.UnitPrice,
                    Quantity = i.Quantity,
                    SubTotal = i.UnitPrice * i.Quantity
                }).ToList()
            };
        }

    }
}
