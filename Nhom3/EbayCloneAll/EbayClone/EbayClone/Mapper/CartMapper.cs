using EbayClone.dto.CartManagement.response;
using EbayClone.Model;

namespace EbayClone.Mapper
{
    public static class CartMapper
    {
        public static CartItemResponseDto ToCartItemDto(CartItem item)
        {
            var price = item.ProductVariant?.Price ?? 0;
            var quantity = item.Quantity;
            return new CartItemResponseDto
            {
                CartItemId = item.Id,
                ProductId = item.ProductVariant.ProductId,
                ProductImage = item.ProductVariant.Product.Images,
                ProductVariantId = item.ProductVariantId,
                VariantName = item.ProductVariant.Name,
                ProductName = item.ProductVariant?.Product?.Name ?? "Unknown Product",
                UnitPrice = price,
                Quantity = quantity,
                SubTotal = price * quantity
            };
        }

        public static CartResponseDto ToCartResponseDto(Cart cart, int? page = null, int? pageSize = null)
        {
            if (cart == null)
            {
                return new CartResponseDto
                {
                    Items = new List<CartItemResponseDto>(),
                    Total = 0
                };
            }

            var allItems = cart.Items?
                .Select(ToCartItemDto)
                .Where(i => i != null)
                .ToList() ?? new List<CartItemResponseDto>();

            int totalItems = allItems.Count;
            var itemsToReturn = allItems;

            int currentPage = page ?? 1;
            int currentPageSize = pageSize ?? totalItems;
            if (currentPageSize <= 0) currentPageSize = 10;

            if (page.HasValue && pageSize.HasValue)
            {
                itemsToReturn = allItems
                    .Skip((currentPage - 1) * currentPageSize)
                    .Take(currentPageSize)
                    .ToList();
            }

            int totalPages = (int)Math.Ceiling((double)totalItems / currentPageSize);

            return new CartResponseDto
            {
                BuyerId = cart.BuyerId,
                CartId = cart.Id,
                TotalItems = totalItems,
                TotalQuantity = allItems.Sum(i => i.Quantity),
                Page = currentPage,
                PageSize = currentPageSize,
                TotalPages = totalPages == 0 && totalItems > 0 ? 1 : totalPages,
                Items = itemsToReturn,
                Total = allItems.Sum(i => i.SubTotal)
            };
        }
    }
}
