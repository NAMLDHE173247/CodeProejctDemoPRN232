namespace EbayClone.Services.Interface
{
    public interface IStatisticService
    {
        Task<List<decimal>> GetGMV(DateOnly start, string period);
        Task<List<decimal>> GetTakeRate(DateOnly start,string period);
        Task<List<decimal>> GetRepeatPurchaseRate(DateOnly start,string period);
        Task<List<decimal>> GetActiveBuyersVsSellers(DateOnly start, string period);
        Task<List<decimal>> GetSellerRetentionRate(DateOnly start);
        Task<List<decimal>> GetAverageItemsPerSeller(DateOnly start, string period);
        Task<List<decimal>> GetODR(DateOnly start, string period);
        Task<List<decimal>> GetDisputeRate(DateOnly start, string period);
        Task<List<decimal>> GetAOV(DateOnly start, string period);
    }
}
