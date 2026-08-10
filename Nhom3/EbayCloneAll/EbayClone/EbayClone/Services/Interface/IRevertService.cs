namespace EbayClone.Services.Interface
{
    public interface IRevertService
    {

        Task Revert(Guid auditId);
    }
}