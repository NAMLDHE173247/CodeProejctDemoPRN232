namespace EbayClone.Services.Interface
{
    using EbayClone.Model;
    public interface IProductVariantService
    {
        Task<ProductVariant> GetVariantOrThrowAsync(int variantId);
        void ValidateQuantity(int quantity, ProductVariant variant);
    }
}
