using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers
{
    [Route("api/recommend")]
    [ApiController]
    public class RecommendationController : ControllerBase
    {
        private readonly RecommendationService _service;
        private readonly IProductService _productService;

        public RecommendationController(
            RecommendationService service,
            IProductService productService)
        {
            _service = service;
            _productService = productService;
        }

        [HttpGet("{userId}")]
        public async Task<IActionResult> GetRecommend(int userId)
        {
            // Get trending products so we don't have to evaluate ML on hundreds of thousands of items simultaneously
            var products = await _productService.GetTrendingProductsAsync();

            var scored = products
                .Select(p => new
                {
                    Product = p,
                    Score = _service.Predict(userId, p.Id)
                })
                .OrderByDescending(x => x.Score)
                .Take(10)
                .Select(x => x.Product);

            return Ok(scored);
        }
    }
}
