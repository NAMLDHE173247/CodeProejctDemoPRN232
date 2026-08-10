using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.ProductManagement.Request;
using EbayClone.dto.ProductManagement.Response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Services.Interface;
using EbayClone.Ulties;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.Drawing;
using System.Diagnostics;

namespace EbayClone.Controllers.Products
{
    [Route("api/products")]
    [ApiController]
    public class ProductController : ControllerBase
    {
        private readonly IProductService _productService;
        private readonly ITrackingService _trackingService;
        

        public ProductController(
            IProductService productService,
            ITrackingService trackingService,
            ElasticsearchService elasticService,
            RecommendationService recommendService)
        {
            _productService = productService;
            _trackingService = trackingService;
 
        }
        [HttpGet("low-reputation")]
        public async Task<ActionResult<ApiResponse<Pagination<LowReputationProduct>>>> GetLowReputation([FromQuery] int page = 1, [FromQuery] int size = 10)
        {
            List<LowReputationProduct> lowReputationProducts = await _productService.GetLowReputationProductsAsync();
            List<LowReputationProduct> result = Ulti<LowReputationProduct>.Paging(lowReputationProducts, page, size, out int totalItems, out int totalPages);
            return Ok(new ApiResponse<Pagination<LowReputationProduct>>
            {
                Data = new Pagination<LowReputationProduct>
                {
                    TotalItems = totalItems,
                    TotalPages = totalPages,
                    Items = result,
                    Page = page,
                    PageSize = size
                },
                Status = Success.GET_LOW_REPUTATION_PRODUCTS.Status,
                Code = Success.GET_LOW_REPUTATION_PRODUCTS.Code
            });
        }
        [HttpGet("{id:int}")]
        public async Task<ActionResult> GetDetailProduct(
            [FromRoute] int id,
            [FromQuery] string? source = null,
            [FromQuery] string? keyword = null,
            [FromQuery] int? categoryId = null)
        {
            Product product = await _productService.GetProductAsync(id);

            if (!string.IsNullOrWhiteSpace(source) || !string.IsNullOrWhiteSpace(keyword) || categoryId.HasValue)
            {
                _ = _trackingService.TrackClickProduct(
                    id,
                    source,
                    keyword,
                    categoryId?.ToString());
            }

            _ = _trackingService.TrackViewProduct(
                id,
                product.Store?.UserId,
                product.IsAuction ? "auction" : "buy_now");

            var productDto = ProductMapper.FromProductToDetailDto(product);

            return Ok(new ApiResponse<ProductDetailResponseDto>
            {
                Code = Success.GET_PRODUCT.Code,
                Status = Success.GET_PRODUCT.Status,
                Data = productDto
            });
        }
        //[Authorize]
        //    [HttpGet("home")]
        //    public async Task<ActionResult> GetProducts(
        // [FromQuery] ProductSearchDto searchDto,
        //[FromQuery] int page = 1,
        //[FromQuery] int size = 10)
        //    {
        //        int? userId = null;

        //        if (User.Identity.IsAuthenticated)
        //        {
        //            userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier).Value);
        //        }

        //        List<Product> products;

        //        if (!string.IsNullOrEmpty(searchDto.Keyword))
        //        {
        //            products = await _productService.SearchElasticAsync(searchDto.Keyword);

        //            _ = _trackingService.TrackSearch(searchDto.Keyword);
        //        }
        //        else if (userId != null)
        //        {
        //            products = await _productService.GetHybridRecommend(userId.Value);
        //        }
        //        else
        //        {
        //            products = await _productService.GetTrendingProductsAsync();
        //        }

        //        var productDtos = products
        //            .Select(p => ProductMapper.FromProductToDto(p))
        //            .ToList();

        //        var result = Ulti<ProductResponseDto>.Paging(
        //            productDtos, page, size,
        //            out int totalItems, out int totalPages);

        //        return Ok(new ApiResponse<Pagination<ProductResponseDto>>
        //        {
        //            Data = new Pagination<ProductResponseDto>
        //            {
        //                TotalItems = totalItems,
        //                Items = result,
        //                Page = page,
        //                PageSize = size,
        //                TotalPages = totalPages
        //            },
        //            Code = Success.GET_PRODUCTS.Code,
        //            Status = Success.GET_PRODUCTS.Status,
        //        });
        //    }
        //[Authorize]
        [HttpGet("home")]
        public async Task<ActionResult<ApiResponse<Pagination<ProductResponseDto>>>> GetProducts([FromQuery] ProductSearchDto searchDto, [FromQuery] int page = 1, [FromQuery] int size = 10)
        {
            var stopwatch = Stopwatch.StartNew();
            List<Product> products = await _productService.GetProductsAsync(searchDto);
            stopwatch.Stop();

            var hasKeyword = !string.IsNullOrWhiteSpace(searchDto.Keyword);
            var hasFilters = searchDto.CategoryId.HasValue || searchDto.MinPrice.HasValue || searchDto.MaxPrice.HasValue;

            if (!hasKeyword && !hasFilters)
            {
                _ = _trackingService.TrackViewHomepage();
            }

            if (hasKeyword)
            {
                _ = _trackingService.TrackBeginSearch("products_home");
                _ = _trackingService.TrackSearch(
                    searchDto.Keyword!.Trim(),
                    searchDto.CategoryId?.ToString(),
                    products.Count,
                    stopwatch.ElapsedMilliseconds);
            }

            if (searchDto.CategoryId.HasValue)
            {
                _ = _trackingService.TrackApplyFilter(
                    "category",
                    searchDto.CategoryId.Value.ToString(),
                    searchDto.Keyword,
                    searchDto.CategoryId.Value.ToString());
            }

            if (searchDto.MinPrice.HasValue)
            {
                _ = _trackingService.TrackApplyFilter(
                    "min_price",
                    searchDto.MinPrice.Value.ToString(),
                    searchDto.Keyword,
                    searchDto.CategoryId?.ToString());
            }

            if (searchDto.MaxPrice.HasValue)
            {
                _ = _trackingService.TrackApplyFilter(
                    "max_price",
                    searchDto.MaxPrice.Value.ToString(),
                    searchDto.Keyword,
                    searchDto.CategoryId?.ToString());
            }

            List<ProductResponseDto> productResponseDtos = products.Select(p => ProductMapper.FromProductToDto(p)).ToList();
            List<ProductResponseDto> result = Ulti<ProductResponseDto>.Paging(productResponseDtos, page, size, out int totalItems, out int totalPages);
            return Ok(new ApiResponse<Pagination<ProductResponseDto>>
            {
                Data = new Pagination<ProductResponseDto>
                {
                    TotalItems = totalItems,
                    Items = productResponseDtos,
                    Page = page,
                    PageSize = size,
                    TotalPages = totalPages
                },
                Code = Success.GET_PRODUCTS.Code,
                Status = Success.GET_PRODUCTS.Status,
            });
        }

        [Authorize]
        [HttpGet("my-products")]
        public async Task<ActionResult<ApiResponse<Pagination<ProductResponseDto>>>> GetMyProducts([FromQuery] int page = 1, [FromQuery] int size = 10)
        {
            try
            {
                string? userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
                if (!int.TryParse(userIdString, out int userId))
                {
                    return Unauthorized(new ApiResponse<object>
                    {
                        Status = "ERROR",
                        Code = 401,
                        Data = "User not authenticated or invalid user claim."
                    });
                }

                List<Product> products = await _productService.GetMyProductsAsync(userId);
                List<ProductResponseDto> productResponseDtos = products.Select(p => ProductMapper.FromProductToDto(p)).ToList();
                List<ProductResponseDto> result = Ulti<ProductResponseDto>.Paging(productResponseDtos, page, size, out int totalItems, out int totalPages);
                
                return Ok(new ApiResponse<Pagination<ProductResponseDto>>
                {
                    Data = new Pagination<ProductResponseDto>
                    {
                        TotalItems = totalItems,
                        Items = result,
                        Page = page,
                        PageSize = size,
                        TotalPages = totalPages
                    },
                    Code = Success.GET_PRODUCTS.Code,
                    Status = Success.GET_PRODUCTS.Status,
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Code = 400,
                    Status = "ERROR",
                    Data = ex.Message
                });
            }
        }
        [HttpGet("suggest")]
        public async Task<ActionResult> SuggestProducts(
            [FromQuery] string q,
            [FromQuery] int size = 10)
        {
            var suggestions = await _productService.GetProductSuggestionsAsync(q, size);

            return Ok(new ApiResponse<List<ProductSuggestionDto>>
            {
                Code = 200,
                Status = "SUCCESS",
                Data = suggestions
            });
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> UpdateProduct([FromRoute] int id, [FromBody] UpdateProductRequestDto request)
        {
            try
            {
                var product = await _productService.UpdateProductAsync(id, request);
                return Ok(new ApiResponse<Product>
                {
                    Status = "SUCCESS",
                    Code = 200,
                    Data = product
                });
            }
            catch (AppException ex)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "ERROR",
                    Code = 400,
                    Data = ex.Message
                });
            }
        }

        [HttpPost("{id}/variants")]
        public async Task<ActionResult> AddVariant([FromRoute] int id, [FromBody] AddVariantRequestDto request)
        {
            try
            {
                var variant = await _productService.AddVariantAsync(id, request);
                return Ok(new ApiResponse<ProductVariant>
                {
                    Status = "SUCCESS",
                    Code = 201,
                    Data = variant
                });
            }
            catch (AppException ex)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "ERROR",
                    Code = 400,
                    Data = ex.Message
                });
            }
        }

        [HttpPut("variants/{variantId}")]
        public async Task<ActionResult> UpdateVariant([FromRoute] int variantId, [FromBody] UpdateVariantRequestDto request)
        {
            try
            {
                var variant = await _productService.UpdateVariantAsync(variantId, request);
                return Ok(new ApiResponse<ProductVariant>
                {
                    Status = "SUCCESS",
                    Code = 200,
                    Data = variant
                });
            }
            catch (AppException ex)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "ERROR",
                    Code = 400,
                    Data = ex.Message
                });
            }
        }

        [HttpDelete("variants/{variantId}")]
        public async Task<ActionResult> DeleteVariant([FromRoute] int variantId)
        {
            try
            {
                await _productService.DeleteVariantAsync(variantId);
                return Ok(new ApiResponse<object>
                {
                    Status = "SUCCESS",
                    Code = 200,
                    Data = "Deleted"
                });
            }
            catch (AppException ex)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "ERROR",
                    Code = 400,
                    Data = ex.Message
                });
            }
        }

        [Authorize(Roles = "SuperAdmin,Admin")]
        [HttpGet("admin/all")]
        public async Task<ActionResult<ApiResponse<Pagination<ProductResponseDto>>>> GetAdminProducts([FromQuery] int? status, [FromQuery] int? categoryId, [FromQuery] int page = 1, [FromQuery] int size = 20)
        {
            try
            {
                var products = await _productService.GetAdminProductsAsync(status, categoryId);
                var productDtos = products.Select(p => {
                    var dto = ProductMapper.FromProductToDto(p);
                    // Đảm bảo các trường cho Admin luôn có giá trị
                    dto.ApprovalStatus = p.ApprovalStatus;
                    dto.StoreName = p.Store?.Name ?? "N/A";
                    dto.StoreId = p.StoreId;
                    dto.CategoryName = p.Category?.Name ?? "N/A";
                    dto.Price = p.Price;
                    return dto;
                }).ToList();

                var result = Ulti<ProductResponseDto>.Paging(productDtos, page, size, out int totalItems, out int totalPages);

                return Ok(new ApiResponse<Pagination<ProductResponseDto>>
                {
                    Data = new Pagination<ProductResponseDto>
                    {
                        TotalItems = totalItems,
                        Items = result,
                        Page = page,
                        PageSize = size,
                        TotalPages = totalPages
                    },
                    Code = 200,
                    Status = "SUCCESS"
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new ApiResponse<object> { Code = 400, Status = "ERROR", Data = ex.Message });
            }
        }

        [Authorize(Roles = "SuperAdmin,Admin")]
        [HttpPut("admin/{id}/status")]
        public async Task<ActionResult> UpdateProductStatus([FromRoute] int id, [FromBody] UpdateStatusRequest request)
        {
            try
            {
                await _productService.UpdateProductStatusAsync(id, request.Status, request.Reason);
                return Ok(new ApiResponse<object> { Code = 200, Status = "SUCCESS", Data = "Updated" });
            }
            catch (AppException ex)
            {
                return BadRequest(new ApiResponse<object> { Code = 400, Status = "ERROR", Data = ex.Message });
            }
        }

        [Authorize(Roles = "SuperAdmin,Admin")]
        [HttpDelete("admin/{id}")]
        public async Task<ActionResult> DeleteProduct([FromRoute] int id)
        {
            try
            {
                await _productService.DeleteProductAsync(id);
                return Ok(new ApiResponse<object> { Code = 200, Status = "SUCCESS", Data = "Deleted" });
            }
            catch (AppException ex)
            {
                return BadRequest(new ApiResponse<object> { Code = 400, Status = "ERROR", Data = ex.Message });
            }
        }

        public class UpdateStatusRequest
        {
            public int Status { get; set; }
            public string Reason { get; set; }
        }
    }
}
