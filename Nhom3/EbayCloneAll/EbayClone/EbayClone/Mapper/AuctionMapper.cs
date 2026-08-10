using EbayClone.dto.Auction.Request;
using EbayClone.dto.Auction.Response;
using EbayClone.Model;

namespace EbayClone.Mapper
{
    public class AuctionMapper
    {
        public static Auction GetAuctionFromCreateRequestDto(CreateAuctionRequestDto requestDto)
        {
            return new Auction
            {
                StartPrice = requestDto.StartPrice,
                CurrentPrice = requestDto.StartPrice, // Initial price is start price
                StepPrice = requestDto.StepPrice,
                StartTime = requestDto.StartTime.ToUniversalTime(),
                EndTime = requestDto.EndTime.ToUniversalTime(),
                Status = AuctionStatus.Active
            };
        }

        public static AuctionResponseDto GetResponseDtoFromOrigin(Auction auction)
        {
            return new AuctionResponseDto
            {
                Id = auction.Id,
                ProductId = auction.ProductId,
                StartPrice = auction.StartPrice,
                CurrentPrice = auction.CurrentPrice,
                StepPrice = auction.StepPrice,
                StartTime = auction.StartTime,
                EndTime = auction.EndTime,
                Status = auction.Status.ToString(),
                WinnerId = auction.WinnerId
            };
        }

        public static AuctionBidResponseDto GetBidResponseDtoFromOrigin(AuctionBid bid)
        {
            return new AuctionBidResponseDto
            {
                Id = bid.Id,
                AuctionId = bid.AuctionId,
                UserId = bid.UserId,
                BidAmount = bid.BidAmount,
                MaxBidAmount = bid.MaxBidAmount,
                BidTime = bid.BidTime
            };
        }
    }
}
