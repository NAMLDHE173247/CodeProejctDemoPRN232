namespace EbayClone.Services.Interface
{
    public interface IAnalyticsService
    {
        Task IncreaseProductView(int productId);

        Task IncreaseProductClick(int productId);

        Task<long> GetProductView(int productId);

    }
}
