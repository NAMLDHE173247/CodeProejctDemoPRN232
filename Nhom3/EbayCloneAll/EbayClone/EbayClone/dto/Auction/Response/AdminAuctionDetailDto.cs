using System;
using System.Collections.Generic;

namespace EbayClone.dto.Auction.Response
{
    public class AdminAuctionDetailDto
    {
        public AdminProductDto Product { get; set; }
        public AdminAuctionInfoDto Auction { get; set; }
        public AdminSellerDto Seller { get; set; }
        public List<AdminBidDto> Bids { get; set; }
        public AdminWinnerDto Winner { get; set; }
    }

    public class AdminProductDto
    {
        public string Name { get; set; }
        public string Description { get; set; }
        public string FullImageGallery { get; set; }
        public string CategoryName { get; set; }
    }

    public class AdminAuctionInfoDto
    {
        public int AuctionId { get; set; }
        public decimal StartPrice { get; set; }
        public decimal CurrentPrice { get; set; }
        public decimal StepPrice { get; set; }
        public int TotalBids { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public string Status { get; set; }
    }

    public class AdminSellerDto
    {
        public int SellerId { get; set; }
        public string SellerUsername { get; set; }
        public string Email { get; set; }
        public string Status { get; set; } // Depending on user status mapping (e.g. 1 Active, etc)
    }

    public class AdminBidDto
    {
        public int BidId { get; set; }
        public string BidderName { get; set; }
        public decimal BidAmount { get; set; }
        public decimal? MaxBidAmount { get; set; }
        public DateTime BidTime { get; set; }
        public bool IsWinningBid { get; set; }
    }

    public class AdminWinnerDto
    {
        public int WinnerId { get; set; }
        public string WinnerName { get; set; }
        public decimal WinningAmount { get; set; }
    }
}
