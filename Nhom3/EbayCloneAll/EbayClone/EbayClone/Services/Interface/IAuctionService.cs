    using EbayClone.dto;
using EbayClone.dto.Auction.Request;
using EbayClone.dto.Auction.Response;

namespace EbayClone.Services.Interface
{
    public interface IAuctionService
    {
        Task<AuctionResponseDto> CreateAuctionAsync(CreateAuctionRequestDto request);
        //Task<AuctionBidResponseDto> PlaceBidAsync(int userId, BidRequestDto request);
        //Task<AuctionResponseDto> GetAuctionByIdAsync(int auctionId);
        //Task<List<TopBidderDto>> GetTopBiddersAsync(int auctionId);
        Task<AuctionResponseDto> GetAuctionByProductIdAsync(int productId);
        Task<List<TopBidderDto>> GetTopBiddersByProductIdAsync(int productId);
        Task<AuctionBidResponseDto> PlaceBidByProductIdAsync(int userId, int productId, BidRequestDto request);
        Task<List<AdminAuctionDto>> GetAdminAuctionsAsync();
        Task<AdminAuctionDetailDto> GetAdminAuctionDetailAsync(int auctionId);
        Task<bool> SuspendAuctionAsync(int auctionId, string reason);
        Task<bool> UnsuspendAuctionAsync(int auctionId);
        Task<bool> CancelAuctionAsync(int auctionId);
        Task<bool> CancelBidByProductIdAsync(int userId, int productId);
    }
}
