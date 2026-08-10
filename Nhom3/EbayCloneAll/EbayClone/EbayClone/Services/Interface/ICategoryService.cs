using EbayClone.Model;

namespace EbayClone.Services.Interface
{
    public interface ICategoryService
    {
        public Task<List<Category>> GetCategories();
    }
}
