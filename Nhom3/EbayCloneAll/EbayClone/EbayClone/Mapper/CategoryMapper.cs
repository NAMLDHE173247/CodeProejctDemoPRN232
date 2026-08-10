using EbayClone.dto.Category.Response;
using EbayClone.Model;

namespace EbayClone.Mapper
{
    public class CategoryMapper
    {
        public static CategoryResponseDto GetResponseDtoFromOrigin(Category category)
        {
            if(category == null)
            {
                return null;
            }
            return new CategoryResponseDto
            {
                Id = category.Id,
                Name = category.Name,
            };
        }
    }
}
