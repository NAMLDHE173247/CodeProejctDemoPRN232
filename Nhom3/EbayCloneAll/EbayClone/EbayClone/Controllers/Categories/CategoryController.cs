using EbayClone.Constants;
using EbayClone.dto;
using EbayClone.dto.Category.Response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.Categories
{
    [Route("api/categories")]
    [ApiController]
    public class CategoryController : ControllerBase
    {
        private readonly ICategoryService _categoryService;
        public CategoryController(ICategoryService categoryService)
        {
            _categoryService = categoryService;    
        }
        [HttpGet]
        public async Task<ActionResult<ApiResponse<List<CategoryResponseDto>>>> GetCategories()
        {
            List<Category> categories = await _categoryService.GetCategories();
            return Ok(new ApiResponse<List<CategoryResponseDto>>()
            {
                Code = Success.GET_CATEGORIES.Code,
                Status = Success.GET_CATEGORIES.Status,
                Data = categories.Select(s => CategoryMapper.GetResponseDtoFromOrigin(s)).ToList()
            });
        }
    }
}
