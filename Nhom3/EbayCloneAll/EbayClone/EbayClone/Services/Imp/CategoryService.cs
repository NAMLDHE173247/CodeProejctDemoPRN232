using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class CategoryService : ICategoryService
    {
        private readonly SQLServerDBContext _dbContext;
        public CategoryService(SQLServerDBContext dbContext)
        {
            _dbContext = dbContext;
        }
        public async Task<List<Category>> GetCategories()
        {

            return await _dbContext.Categories.ToListAsync();
        }
    }
}
