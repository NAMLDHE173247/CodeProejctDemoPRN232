using EbayClone.CustomException;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class CartItemService : ICartItemService
    {
        private readonly SQLServerDBContext _dbContext;
        public CartItemService(SQLServerDBContext dbContext)
        {
            _dbContext = dbContext;
        }

        public async Task AddOrUpdateItemAsync(Cart cart, int variantId, int quantity)
        {
            var variant = await _dbContext.ProductVariants
                .Include(v => v.Product)
                .FirstOrDefaultAsync(v => v.Id == variantId);

            if (variant == null)
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);

            // Tìm item trong collection đã load (đang active)
            var activeItem = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId && i.isActive == true);

            int totalQuantity = activeItem != null ? activeItem.Quantity + quantity : quantity;

            // Check MinOrderQuantity and MaxOrderQuantity
            if (variant.Product != null)
            {
                if (totalQuantity < variant.Product.MinOrderQuantity)
                    throw new AppException(Constants.Fail.INVALID_QUALITY);
                if (totalQuantity > variant.Product.MaxOrderQuantity)
                    throw new AppException(Constants.Fail.INVALID_QUALITY);
            }

            if (totalQuantity > variant.Quantity)
                throw new AppException(Constants.Fail.NOT_ENOUGH_STOCK);

            if (activeItem != null)
            {
                // Item đang active → cộng thêm
                activeItem.Quantity += quantity;
            }
            else
            {
                // Chưa từng có hoặc chỉ có bản cũ đã thanh toán → tạo mới record
                cart.Items.Add(new CartItem
                {
                    ProductVariantId = variantId,
                    Quantity = quantity,
                    isActive = true
                });
            }
            await _dbContext.SaveChangesAsync();
        }

        public async Task UpdateItemQuantityAsync(Cart cart, int variantId, int quantity)
        {
            var variant = await _dbContext.ProductVariants
                .Include(v => v.Product)
                .FirstOrDefaultAsync(v => v.Id == variantId);

            if (variant == null)
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);

            // Check MinOrderQuantity and MaxOrderQuantity
            if (variant.Product != null)
            {
                if (quantity < variant.Product.MinOrderQuantity)
                    throw new AppException(Constants.Fail.INVALID_QUALITY);
                if (quantity > variant.Product.MaxOrderQuantity)
                    throw new AppException(Constants.Fail.INVALID_QUALITY);
            }

            if (quantity > variant.Quantity)
                throw new AppException(Constants.Fail.NOT_ENOUGH_STOCK);

            var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId && i.isActive == true);

            if (item != null)
            {
                item.Quantity = quantity; // Replace instead of add
            }
            else
            {
                throw new AppException(Constants.Fail.FAIL_GET_ITEM);
            }
            await _dbContext.SaveChangesAsync();
        }

        public Task<CartItem> GetItemOrThrowAsync(Cart cart, int variantId)
        {
            var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId && i.isActive == true);

            if (item == null)
                throw new AppException(Constants.Fail.FAIL_GET_ITEM);

            return Task.FromResult(item);
        }

        public async Task SubtractItemAsync(Cart cart, int variantId)
        {
            var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId && i.isActive == true);

            if (item == null)
                throw new AppException(Constants.Fail.FAIL_GET_ITEM);

            // Don't go below 1
            if (item.Quantity <= 1)
                return;

            var variant = await _dbContext.ProductVariants
                .Include(v => v.Product)
                .FirstOrDefaultAsync(v => v.Id == variantId);

            if (variant == null)
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);

            int newQuantity = item.Quantity - 1;

            // Check MinOrderQuantity
            if (variant.Product != null && newQuantity < variant.Product.MinOrderQuantity)
                throw new AppException(Constants.Fail.INVALID_QUALITY);

            item.Quantity = newQuantity;
            await _dbContext.SaveChangesAsync();
        }

        public async Task RemoveItemAsync(Cart cart, int variantId)
        {
            var item = cart.Items.FirstOrDefault(i => i.ProductVariantId == variantId && i.isActive == true);

            if (item == null)
                throw new AppException(Constants.Fail.FAIL_GET_ITEM);

            item.isActive = false;
            await _dbContext.SaveChangesAsync();
        }
    }
}
