using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.Auction.Request;
using EbayClone.dto.Auction.Response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using EbayClone.Services;
using Microsoft.AspNetCore.Hosting;
using EbayClone.Ulties;



namespace EbayClone.Services.Imp
{
    public class AuctionService : IAuctionService
    {
        private readonly SQLServerDBContext _dbContext;
        private readonly IWebHostEnvironment _env;
        private SQLServerDBContext context;

        public AuctionService(SQLServerDBContext dbContext, IWebHostEnvironment env)
        {
            _dbContext = dbContext;
            _env = env;
        }

        public AuctionService(SQLServerDBContext context)
        {
            this.context = context;
        }

        public async Task<AuctionResponseDto> CreateAuctionAsync(CreateAuctionRequestDto request)
        {
            var product = new Product
            {
                Name = request.Product.Name,
                Description = request.Product.Description,
                CategoryId = request.Product.CategoryId,
                StoreId = request.Product.StoreId,
                BranchId = request.Product.BranchId,
                Images = await ImageHelper.SaveBase64Images(request.Product.Images, "products", _env.WebRootPath),
                Weight = request.Product.Weight,

                Tags = request.Product.Tags ?? "",
                IsAuction = true,
                Price = request.StartPrice, // Default price as start price
                StockQuantity = 1, // Default quantity for auction
                IsVisible = true 
            };

            // Run automatic moderation
            var review = ProductModerationService.Review(product, new List<ProductVariant>());
            product.ApprovalStatus = review.Status;
            product.RejectReason = review.Reason;
            product.IsVisible = (review.Status == 1);

            await _dbContext.Products.AddAsync(product);
            await _dbContext.SaveChangesAsync();

            var auction = AuctionMapper.GetAuctionFromCreateRequestDto(request);
            auction.ProductId = product.Id;

            await _dbContext.Auctions.AddAsync(auction);
            await _dbContext.SaveChangesAsync();

            return AuctionMapper.GetResponseDtoFromOrigin(auction);
        }

        public async Task<AuctionResponseDto> GetAuctionByProductIdAsync(int productId)
        {
            var auction = await _dbContext.Auctions
                .Where(a => a.ProductId == productId)
                .OrderByDescending(a => a.Id)
                .FirstOrDefaultAsync();

            if (auction == null)
                throw new AppException(Fail.AUCTION_NOT_FOUND);

            return AuctionMapper.GetResponseDtoFromOrigin(auction);
        }

        public async Task<List<TopBidderDto>> GetTopBiddersByProductIdAsync(int productId)
        {
            var auction = await _dbContext.Auctions
                .Where(a => a.ProductId == productId)
                .OrderByDescending(a => a.Id)
                .FirstOrDefaultAsync();

            if (auction == null)
                throw new AppException(Fail.AUCTION_NOT_FOUND);

            var auctionId = auction.Id;

            var topBidders = await _dbContext.AuctionBids
                .Where(b => b.AuctionId == auctionId)
                .GroupBy(b => new { b.UserId, b.User.Name })
                .Select(g => new TopBidderDto
                {
                    UserId = g.Key.UserId,
                    UserName = g.Key.Name,
                    HighestBid = g.Max(b => b.BidAmount)
                })
                .OrderByDescending(t => t.HighestBid)
                .Take(3)
                .ToListAsync();

            return topBidders;
        }

        // ? NEW: đ?t bid theo productId (t?m auctionId r?i g?i logic c?)
        public async Task<AuctionBidResponseDto> PlaceBidByProductIdAsync(
            int userId,
            int productId,
            BidRequestDto request)
        {
            var auction = await _dbContext.Auctions
                .Where(a => a.ProductId == productId)
                .OrderByDescending(a => a.Id)
                .FirstOrDefaultAsync();

            if (auction == null)
                throw new AppException(Fail.AUCTION_NOT_FOUND);

            request.AuctionId = auction.Id; // ? gán AuctionId th?t

            return await PlaceBidAsync(userId, request); // reuse logic c?
        }

        // ----- GI? NGUYÊN LOGIC C? (PlaceBidAsync) -----
        public async Task<AuctionBidResponseDto> PlaceBidAsync(int userId, BidRequestDto request)
        {
            while (true)
            {
                var auction = await _dbContext.Auctions
                    .FirstOrDefaultAsync(a => a.Id == request.AuctionId);

                if (auction == null)
                    throw new AppException(Fail.AUCTION_NOT_FOUND);

                if (auction.Status != AuctionStatus.Active &&
                    auction.Status != AuctionStatus.Scheduled)
                    throw new AppException(Fail.AUCTION_NOT_ACTIVE);

                if (DateTime.UtcNow > auction.EndTime)
                {
                    auction.Status = AuctionStatus.Ended;
                    await _dbContext.SaveChangesAsync();
                    throw new AppException(Fail.AUCTION_ENDED);
                }

                if (DateTime.UtcNow < auction.StartTime)
                    throw new AppException(
                        System.Net.HttpStatusCode.BadRequest,
                        400,
                        "Auction has not started yet"
                    );

                if (request.BidAmount < auction.CurrentPrice + auction.StepPrice &&
                    request.BidAmount != auction.StartPrice)
                    throw new AppException(Fail.BID_TOO_LOW);

                var highestProxyBid = await _dbContext.AuctionBids
                    .Where(b =>
                        b.AuctionId == request.AuctionId &&
                        b.UserId != userId &&
                        b.MaxBidAmount != null)
                    .OrderByDescending(b => b.MaxBidAmount)
                    .FirstOrDefaultAsync();

                var newBidAmount = request.BidAmount;

                if (highestProxyBid != null &&
                    highestProxyBid.MaxBidAmount >= request.BidAmount)
                {
                    if (request.MaxBidAmount != null &&
                        request.MaxBidAmount > highestProxyBid.MaxBidAmount)
                    {
                        newBidAmount =
                            highestProxyBid.MaxBidAmount.Value + auction.StepPrice;
                    }
                    else
                    {
                        newBidAmount = request.MaxBidAmount ?? request.BidAmount;

                        var proxyAutoBid = new AuctionBid
                        {
                            AuctionId = request.AuctionId,
                            UserId = highestProxyBid.UserId,
                            BidAmount =
                                newBidAmount + auction.StepPrice <=
                                highestProxyBid.MaxBidAmount
                                    ? newBidAmount + auction.StepPrice
                                    : highestProxyBid.MaxBidAmount.Value,
                            MaxBidAmount = highestProxyBid.MaxBidAmount,
                            BidTime = DateTime.UtcNow
                        };

                        auction.CurrentPrice = proxyAutoBid.BidAmount;
                        auction.WinnerId = proxyAutoBid.UserId;

                        await _dbContext.AuctionBids.AddAsync(proxyAutoBid);

                        try
                        {
                            await _dbContext.SaveChangesAsync();

                            throw new AppException(
                                System.Net.HttpStatusCode.BadRequest,
                                400,
                                "You were immediately outbid by an auto-bid system."
                            );
                        }
                        catch (DbUpdateConcurrencyException)
                        {
                            continue;
                        }
                    }
                }

                var bid = new AuctionBid
                {
                    AuctionId = request.AuctionId,
                    UserId = userId,
                    BidAmount = newBidAmount,
                    MaxBidAmount = request.MaxBidAmount,
                    BidTime = DateTime.UtcNow
                };

                auction.CurrentPrice = newBidAmount;
                auction.WinnerId = userId;

                await _dbContext.AuctionBids.AddAsync(bid);

                try
                {
                    await _dbContext.SaveChangesAsync();
                    return AuctionMapper.GetBidResponseDtoFromOrigin(bid);
                }
                catch (DbUpdateConcurrencyException)
                {
                    _dbContext.Entry(auction).Reload();
                    continue;
                }
            }
        }

        public async Task<List<AdminAuctionDto>> GetAdminAuctionsAsync()
        {
            var auctions = await _dbContext.Auctions
                .Include(a => a.Product)
                .ThenInclude(p => p.Category)
                .Include(a => a.Product)
                .ThenInclude(p => p.Store)
                .ThenInclude(s => s.User)
                .Include(a => a.Bids)
                .ToListAsync();

            var dtos = auctions.Select(a => new AdminAuctionDto
            {
                Id = a.Id,
                ProductName = a.Product?.Name ?? "Unknown Product",
                ThumbnailImage = GetThumbnail(a.Product?.Images),
                SellerName = a.Product?.Store?.User?.Name ?? "Unknown Seller",
                SellerId = a.Product?.Store?.UserId ?? 0,
                CategoryName = a.Product?.Category?.Name ?? "Unknown Category",
                StartPrice = a.StartPrice,
                CurrentPrice = a.CurrentPrice,
                BidCount = a.Bids?.Count ?? 0,
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                Status = a.Status.ToString(),
                IsApproved = a.Product?.ApprovalStatus == 1,
                IsSuspicious = a.Product?.ApprovalStatus == 3
            }).ToList();

            return dtos;
        }

        public async Task<AdminAuctionDetailDto> GetAdminAuctionDetailAsync(int auctionId)
        {
            var auction = await _dbContext.Auctions
                .Include(a => a.Product)
                .ThenInclude(p => p.Category)
                .Include(a => a.Product)
                .ThenInclude(p => p.Store)
                .ThenInclude(s => s.User)
                .Include(a => a.Bids)
                .ThenInclude(b => b.User)
                .Include(a => a.Winner)
                .FirstOrDefaultAsync(a => a.Id == auctionId);

            if (auction == null)
            {
                throw new AppException(Fail.AUCTION_NOT_FOUND);
            }

            var detailDto = new AdminAuctionDetailDto
            {
                Product = new AdminProductDto
                {
                    Name = auction.Product?.Name ?? "N/A",
                    Description = auction.Product?.Description ?? "N/A",
                    FullImageGallery = auction.Product?.Images ?? "N/A",
                    CategoryName = auction.Product?.Category?.Name ?? "N/A"
                },
                Auction = new AdminAuctionInfoDto
                {
                    AuctionId = auction.Id,
                    StartPrice = auction.StartPrice,
                    CurrentPrice = auction.CurrentPrice,
                    StepPrice = auction.StepPrice,
                    TotalBids = auction.Bids?.Count ?? 0,
                    StartTime = auction.StartTime,
                    EndTime = auction.EndTime,
                    Status = auction.Status.ToString()
                },
                Seller = new AdminSellerDto
                {
                    SellerId = auction.Product?.Store?.UserId ?? 0,
                    SellerUsername = auction.Product?.Store?.User?.Name ?? "N/A",
                    Email = auction.Product?.Store?.User?.Email ?? "N/A",
                    Status = auction.Product?.Store?.User?.Status.ToString() ?? "N/A"
                },
                Bids = auction.Bids?.Select(b => new AdminBidDto
                {
                    BidId = b.Id,
                    BidderName = b.User?.Name ?? "Unknown",
                    BidAmount = b.BidAmount,
                    MaxBidAmount = b.MaxBidAmount,
                    BidTime = b.BidTime,
                    IsWinningBid = (auction.WinnerId == b.UserId && auction.CurrentPrice == b.BidAmount)
                }).OrderByDescending(b => b.BidAmount).ToList() ?? new List<AdminBidDto>(),
                Winner = auction.Winner != null ? new AdminWinnerDto
                {
                    WinnerId = auction.Winner.Id,
                    WinnerName = auction.Winner.Name,
                    WinningAmount = auction.CurrentPrice // or from the winning bid
                } : null
            };

            return detailDto;
        }

        private string GetThumbnail(string imagesString)

        {
            if (string.IsNullOrEmpty(imagesString))
                return string.Empty;

            // Assuming images are comma-separated or similar, just taking the first one
            var images = imagesString.Split(new[] { ',', '|', ';' }, StringSplitOptions.RemoveEmptyEntries);
            return images.Length > 0 ? images[0].Trim() : string.Empty;
        }
        public async Task<bool> SuspendAuctionAsync(int auctionId, string reason)
        {
            var auction = await _dbContext.Auctions.Include(a => a.Product).FirstOrDefaultAsync(a => a.Id == auctionId);
            if (auction == null) throw new AppException(Fail.AUCTION_NOT_FOUND);

            auction.Status = AuctionStatus.Cancelled;
            if (auction.Product != null)
            {
                auction.Product.ApprovalStatus = 3; // Flagged
                auction.Product.IsVisible = false;
                auction.Product.RejectReason = reason;
            }

            await _dbContext.SaveChangesAsync();
            return true;
        }

        public async Task<bool> UnsuspendAuctionAsync(int auctionId)
        {
            var auction = await _dbContext.Auctions.Include(a => a.Product).FirstOrDefaultAsync(a => a.Id == auctionId);
            if (auction == null) throw new AppException(Fail.AUCTION_NOT_FOUND);

            // Determine correct status based on time
            var now = DateTime.UtcNow;
            if (now < auction.StartTime) auction.Status = AuctionStatus.Scheduled;
            else if (now >= auction.StartTime && now <= auction.EndTime) auction.Status = AuctionStatus.Active;
            else auction.Status = AuctionStatus.Ended;

            if (auction.Product != null)
            {
                auction.Product.ApprovalStatus = 1; // Approved
                auction.Product.IsVisible = true;
                auction.Product.RejectReason = null;
            }

            await _dbContext.SaveChangesAsync();
            return true;
        }

        public async Task<bool> CancelAuctionAsync(int auctionId)
        {
            var auction = await _dbContext.Auctions.FirstOrDefaultAsync(a => a.Id == auctionId);
            if (auction == null) throw new AppException(Fail.AUCTION_NOT_FOUND);

            auction.Status = AuctionStatus.Cancelled;

            await _dbContext.SaveChangesAsync();
            return true;
        }
        public async Task<bool> CancelBidByProductIdAsync(int userId, int productId)
        {
            var auction = await _dbContext.Auctions
                .Where(a => a.ProductId == productId)
                .OrderByDescending(a => a.Id)
                .FirstOrDefaultAsync();

            if (auction == null)
                throw new AppException(Fail.AUCTION_NOT_FOUND);

            if (auction.Status != AuctionStatus.Active && auction.Status != AuctionStatus.Scheduled)
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, "Auction is not active");

            var userBids = await _dbContext.AuctionBids
                .Where(b => b.AuctionId == auction.Id && b.UserId == userId)
                .ToListAsync();

            if (!userBids.Any())
                throw new AppException(System.Net.HttpStatusCode.NotFound, 404, "No bids found for this user on this auction");

            _dbContext.AuctionBids.RemoveRange(userBids);
            await _dbContext.SaveChangesAsync();

            var highestRemainingBid = await _dbContext.AuctionBids
                .Where(b => b.AuctionId == auction.Id)
                .OrderByDescending(b => b.BidAmount)
                .FirstOrDefaultAsync();

            if (highestRemainingBid != null)
            {
                auction.CurrentPrice = highestRemainingBid.BidAmount;
                auction.WinnerId = highestRemainingBid.UserId;
            }
            else
            {
                auction.CurrentPrice = auction.StartPrice;
                auction.WinnerId = null;
            }

            await _dbContext.SaveChangesAsync();
            return true;
        }
    }
}

