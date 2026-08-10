using System.Threading.Tasks;

namespace EbayClone.Services.Interface
{
    public interface ITemplateService
    {
        Task<(string Subject, string Body)> RenderTemplateAsync(string templateCode, object data);
        void ClearCache(string templateCode);
    }
}
