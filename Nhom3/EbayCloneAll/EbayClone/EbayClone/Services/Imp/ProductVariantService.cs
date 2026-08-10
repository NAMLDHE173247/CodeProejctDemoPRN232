using EbayClone.CustomException;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class ProductVariantService : IProductVariantService
    {
        private readonly SQLServerDBContext _dbContext;
        public ProductVariantService(SQLServerDBContext dbcontext)
        {
            _dbContext = dbcontext;
        }
        public async Task<ProductVariant> GetVariantOrThrowAsync(int variantId)
        {
            var variant = await _dbContext.ProductVariants.Include(v => v.Product).FirstOrDefaultAsync(v => v.Id == variantId);
            if (variant == null)
            {
                throw new AppException(Constants.Fail.FAIL_GET_PRODUCT);
            }
            return variant;
        }

        public void ValidateQuantity(int quantity, ProductVariant variant)
        {
            if (quantity < 0)
            {
                throw new AppException(Constants.Fail.INVALID_QUALITY);
            }
            if (quantity > variant.Quantity)
            {
                throw new AppException(Constants.Fail.NOT_ENOUGH_STOCK);
            }
        }
    }
}
