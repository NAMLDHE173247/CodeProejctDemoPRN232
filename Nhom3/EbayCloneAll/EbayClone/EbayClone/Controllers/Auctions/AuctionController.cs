using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.dto.Auction.Request;
using EbayClone.dto.Auction.Response;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace EbayClone.Controllers.Auctions
{
    [Route("api/auctions")]
    [ApiController]
    public class AuctionController : ControllerBase
    {
        private readonly IAuctionService _auctionService;
        private readonly ITrackingService _trackingService;

        public AuctionController(IAuctionService auctionService, ITrackingService trackingService)
        {
            _auctionService = auctionService;
            _trackingService = trackingService;
        }

        [HttpPost]
        [Authorize(Roles = "Seller")]
        public async Task<ActionResult<ApiResponse<AuctionResponseDto>>> CreateAuction([FromBody] CreateAuctionRequestDto request)
        {
            try
            {
                _ = _trackingService.TrackCreateListing(
                    categoryId: request.Product.CategoryId,
                    isAuction: true);

                var auction = await _auctionService.CreateAuctionAsync(request);
                _ = _trackingService.TrackPublishListing(
                    auction.ProductId,
                    request.Product.CategoryId,
                    true);
                return Ok(new ApiResponse<AuctionResponseDto>
                {
                    Code = Success.CREATE_AUCTION_SUCCESS.Code,
                    Status = Success.CREATE_AUCTION_SUCCESS.Status,
                    Data = auction
                });
            }
            catch (AppException ex)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Code = ex.Code,
                    Status = ex.Message
                });
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<AuctionResponseDto>>> GetAuctionByProductId(int id)
        {
            try
            {
                var auction = await _auctionService.GetAuctionByProductIdAsync(id);
                return Ok(new ApiResponse<AuctionResponseDto>
                {
                    Code = Success.GET_AUCTION_SUCCESS.Code,
                    Status = Success.GET_AUCTION_SUCCESS.Status,
                    Data = auction
                });
            }
            catch (AppException ex)
            {
                return NotFound(new ApiResponse<object>
                {
                    Code = ex.Code,
                    Status = ex.Message
                });
            }
        }

        [HttpGet("{id}/top-bidders")]
        public async Task<ActionResult<ApiResponse<List<TopBidderDto>>>> GetTopBiddersByProductId(int id)
        {
            try
            {
                var topBidders = await _auctionService.GetTopBiddersByProductIdAsync(id);
                return Ok(new ApiResponse<List<TopBidderDto>>
                {
                    Code = Success.GET_TOP_BIDDERS_SUCCESS.Code,
                    Status = Success.GET_TOP_BIDDERS_SUCCESS.Status,
                    Data = topBidders
                });
            }
            catch (AppException ex)
            {
                return NotFound(new ApiResponse<object>
                {
                    Code = ex.Code,
                    Status = ex.Message
                });
            }
        }

        [HttpPost("{id}/bid")]
        [Authorize]
        public async Task<ActionResult<ApiResponse<AuctionBidResponseDto>>> PlaceBidByProductId(int id, [FromBody] BidRequestDto request)
        {
            try
            {
                var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
                {
                    return Unauthorized(new ApiResponse<object>
                    {
                        Code = 401,
                        Status = "Unauthorized access"
                    });
                }

                var bidDetail = await _auctionService.PlaceBidByProductIdAsync(userId, id, request);
                _ = _trackingService.TrackPlaceBid(
                    bidDetail.AuctionId,
                    bidDetail.Id,
                    bidDetail.BidAmount,
                    id);

                return Ok(new ApiResponse<AuctionBidResponseDto>
                {
                    Code = Success.PLACE_BID_SUCCESS.Code,
                    Status = Success.PLACE_BID_SUCCESS.Status,
                    Data = bidDetail
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                {
                    return NotFound(new ApiResponse<object>
                    {
                        Code = ex.Code,
                        Status = ex.Message
                    });
                }
                return BadRequest(new ApiResponse<object>
                {
                    Code = ex.Code,
                    Status = ex.Message
                });
            }
        }

        [HttpGet("admin/all")]
        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        public async Task<ActionResult<ApiResponse<List<AdminAuctionDto>>>> GetAllAuctionsAdmin()
        {
            try
            {
                var auctions = await _auctionService.GetAdminAuctionsAsync();
                return Ok(new ApiResponse<List<AdminAuctionDto>>
                {
                    Code = 200, // Or mapping to a specific success constant if defined
                    Status = "Success",
                    Data = auctions
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object>
                {
                    Code = 500,
                    Status = "Internal Server Error: " + ex.Message
                });
            }
        }
        [HttpGet("admin/{id}")]
        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        public async Task<ActionResult<ApiResponse<AdminAuctionDetailDto>>> GetAuctionDetailAdmin(int id)
        {
            try
            {
                var auctionDetail = await _auctionService.GetAdminAuctionDetailAsync(id);
                return Ok(new ApiResponse<AdminAuctionDetailDto>
                {
                    Code = 200,
                    Status = "Success",
                    Data = auctionDetail
                });
            }
            catch (AppException ex)
            {
                return NotFound(new ApiResponse<object>
                {
                    Code = ex.Code,
                    Status = ex.Message
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ApiResponse<object>
                {
                    Code = 500,
                    Status = "Internal Server Error: " + ex.Message
                });
            }
        }
        [HttpPost("admin/{id}/suspend")]
        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        public async Task<ActionResult<ApiResponse<object>>> SuspendAuction(int id, [FromBody] AdminAuctionActionRequestDto request)
        {
            try
            {
                await _auctionService.SuspendAuctionAsync(id, request.Reason);
                return Ok(new ApiResponse<object>
                {
                    Code = 200,
                    Status = "Auction suspended successfully"
                });
            }
            catch (AppException ex)
            {
                return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
        }

        [HttpPost("admin/{id}/unsuspend")]
        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        public async Task<ActionResult<ApiResponse<object>>> UnsuspendAuction(int id)
        {
            try
            {
                await _auctionService.UnsuspendAuctionAsync(id);
                return Ok(new ApiResponse<object>
                {
                    Code = 200,
                    Status = "Auction unsuspended successfully"
                });
            }
            catch (AppException ex)
            {
                return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
        }

        [HttpPost("admin/{id}/cancel")]
        [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
        public async Task<ActionResult<ApiResponse<object>>> CancelAuction(int id)
        {
            try
            {
                await _auctionService.CancelAuctionAsync(id);
                return Ok(new ApiResponse<object>
                {
                    Code = 200,
                    Status = "Auction cancelled successfully"
                });
            }
            catch (AppException ex)
            {
                return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
        }

        [HttpPost("product/{productId}/cancel-bid")]
        [Authorize]
        public async Task<ActionResult<ApiResponse<object>>> CancelBidByProductId(int productId)
        {
            try
            {
                var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
                if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
                {
                    return Unauthorized(new ApiResponse<object>
                    {
                        Code = 401,
                        Status = "Unauthorized access"
                    });
                }

                await _auctionService.CancelBidByProductIdAsync(userId, productId);
                return Ok(new ApiResponse<object>
                {
                    Code = 200,
                    Status = "Bid cancelled successfully"
                });
            }
            catch (AppException ex)
            {
                if (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
                {
                    return NotFound(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
                }
                return BadRequest(new ApiResponse<object> { Code = ex.Code, Status = ex.Message });
            }
        }
    }
}
