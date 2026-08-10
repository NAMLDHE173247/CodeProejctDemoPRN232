using EbayClone.dto;
using EbayClone.dto.ProductManagement.Request;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.Products
{
    [ApiController]
    [Route("api/products")]
    public class AddProduct : ControllerBase
    {
        private readonly IProductService _productService;
        private readonly ITrackingService _trackingService;

        public AddProduct(IProductService productService, ITrackingService trackingService)
        {
            _productService = productService;
            _trackingService = trackingService;
        }

        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] CreateProductWithVariantsRequest request)
        {
            try
            {
                _ = _trackingService.TrackCreateListing(
                    categoryId: request.CategoryId,
                    isAuction: request.IsAuction);

                var product = await _productService.CreateProductAsync(request);
                _ = _trackingService.TrackPublishListing(
                    product.Id,
                    request.CategoryId,
                    request.IsAuction);

                return Ok(new ApiResponse<object>
                {
                    Status = "SUCCESS",
                    Code = 201,
                    Data = new
                    {
                        ProductId = product.Id,
                        Status = product.ApprovalStatus,
                        Reason = product.RejectReason
                    }
                });
            }
            catch (Exception ex)
            {
                // Ở dự án thực tế nên log exception ở đây (ví dụ: _logger.LogError(ex, "..."))
                return StatusCode(500, new ApiResponse<object>
                {
                    Status = "ERROR",
                    Code = 500,
                    // Lưu ý: Tạm thời mở exception ra để bạn dễ debug lỗi khi test Postman
                    Data = "Có lỗi xảy ra: " + (ex.InnerException?.Message ?? ex.Message)
                });
            }
        }

        [HttpGet("approved")]
        public async Task<IActionResult> GetApprovedProducts()
        {
            var products = await _productService.GetApprovedProductsAsync();
            return Ok(products);
        }
    }
}
