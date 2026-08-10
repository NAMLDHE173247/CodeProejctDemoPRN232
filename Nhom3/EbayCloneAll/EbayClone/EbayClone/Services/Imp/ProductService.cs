using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.ProductManagement.Request;
using EbayClone.dto.ProductManagement.Response;
using EbayClone.Enums;
using EbayClone.Helpers;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Options;
using EbayClone.Services;
using EbayClone.Services.Background;
using EbayClone.Services.Interface;
using EbayClone.Ulties;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using StackExchange.Redis;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;


namespace EbayClone.Services.Imp
{
    public class ProductService : IProductService
    {

        private readonly SQLServerDBContext _dbContext;
        private readonly ProductModerationQueue _moderationQueue;
        private readonly IDatabase _redisDb;
        private readonly IMemoryCache _memoryCache;
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, Lazy<Task<List<ProductResponseDto>>>> _cacheTasks = new();
        private readonly int ReputationCheck = 1;

        private readonly ElasticsearchService _elasticService;
        private readonly RecommendationService _recommendService;
        private readonly TrackingOptions _trackingOptions;
        private readonly ITrackingService _trackingService;
        private readonly IWebHostEnvironment _env;
        private SQLServerDBContext context;
        private ProductModerationQueue moderationQueue;
        private IConnectionMultiplexer object1;
        private IMemoryCache object2;
        private ElasticsearchService elasticService;
        private RecommendationService recommendationService;
        private ITrackingService object3;
        private IOptions<TrackingOptions> trackingOptions;

        public ProductService(
     SQLServerDBContext dbContext,
     ProductModerationQueue moderationQueue,
     IConnectionMultiplexer redisConnection,
     IMemoryCache memoryCache,
     ElasticsearchService elasticService,
     RecommendationService recommendService,
     ITrackingService trackingService,
     IOptions<TrackingOptions> trackingOptions,
     IWebHostEnvironment env)

        {
            _dbContext = dbContext;
            _moderationQueue = moderationQueue;
            _redisDb = redisConnection.GetDatabase();
            _memoryCache = memoryCache;
            _elasticService = elasticService;
            _recommendService = recommendService;
            _trackingService = trackingService;
            _trackingOptions = trackingOptions.Value;
            _env = env;
        }

        public ProductService(SQLServerDBContext context, ProductModerationQueue moderationQueue, IConnectionMultiplexer object1, IMemoryCache object2, ElasticsearchService elasticService, RecommendationService recommendationService, ITrackingService object3, IOptions<TrackingOptions> trackingOptions)
        {
            this.context = context;
            this.moderationQueue = moderationQueue;
            this.object1 = object1;
            this.object2 = object2;
            this.elasticService = elasticService;
            this.recommendationService = recommendationService;
            this.object3 = object3;
            this.trackingOptions = trackingOptions;
        }

        public async Task<List<LowReputationProduct>> GetLowReputationProductsAsync()
        {
            List<Product> result  = await _dbContext.Products.Include(p => p.Store).Include(p => p.ReputationActions).Where(p => p.ReputationActions.Sum(r=> r.ScoreChange) > ReputationCheck).ToListAsync();
            return result.Select(p => ProductMapper.FromProductToLowReputation(p)).ToList();
        }

        public async Task<Product> GetProductAsync(int productId)
        {
            Product? product = await _dbContext.Products
                .Include(p => p.Store)
                .Include(p => p.ReputationActions)
                .Include(p => p.ProductVariants)
                .Include(p => p.Category)
                .Where(p => p.Id == productId)
                .FirstOrDefaultAsync();
            if(product == null)
            {
                throw new AppException(Fail.FAIL_GET_PRODUCT);
            }
            else
            {
                return product;
            }
        }

        public async Task<List<Product>> GetProductsAsync(ProductSearchDto searchDto)
        {
            if(searchDto.MaxPrice< searchDto.MinPrice)
            {
                throw new AppException(Fail.MIN_PRICE_GREATER_MAX_VALUE);
            }
            IQueryable<Product> query = _dbContext.Products.AsNoTracking();

            // Keyword search
            if (!string.IsNullOrWhiteSpace(searchDto.Keyword))
            {
                var keyword = searchDto.Keyword.Trim();

                query = query.Where(p =>
                    p.Name.Contains(keyword) ||
                    p.Tags.Contains(keyword)
                );
            }

            // Category filter
            if (searchDto.CategoryId.HasValue)
            {
                query = query.Where(p => p.CategoryId == searchDto.CategoryId.Value);
            }

            // Min price
            if (searchDto.MinPrice.HasValue)
            {
                query = query.Where(p => p.Price >= searchDto.MinPrice.Value);
            }

            // Max price
            if (searchDto.MaxPrice.HasValue)
            {
                query = query.Where(p => p.Price <= searchDto.MaxPrice.Value);
            }

            return await query.ToListAsync();
        }

        public async Task<List<Product>> GetMyProductsAsync(int userId)
        {
            return await _dbContext.Products
                .Include(p => p.Store)
                .Where(p => p.Store.UserId == userId)
                .ToListAsync();
        }

        public async Task<Product> CreateProductAsync(CreateProductWithVariantsRequest request)
        {
            var product = new Product
            {
                Name = request.Name,
                Description = request.Description,
                CategoryId = request.CategoryId,
                StoreId = request.StoreId,
                BranchId = request.BranchId,
                Images = await ImageHelper.SaveBase64Images(request.Images, "products", _env.WebRootPath),
                Price = request.Price,

                StockQuantity = request.StockQuantity,
                Weight = request.Weight,
                Tags = request.Tags ?? "",
                IsAuction = request.IsAuction,
                AuctionTime = request.IsAuction ? request.AuctionTime : null,
                IsVisible = false // Mặc định ẩn cho đến khi Approved
            };

            // Check if seller is restricted
            var store = await _dbContext.Stores.Include(s => s.User).FirstOrDefaultAsync(s => s.Id == request.StoreId);
            if (store != null && store.User != null && store.User.Status == UserStatus.Restricted)
            {
                var productCount = await _dbContext.Products.CountAsync(p => p.StoreId == request.StoreId);
                if (productCount >= 10)
                {
                    throw new AppException(Constants.Fail.RESTRICTED_SELLER);
                }
            }

            var variants = request.Variants?.Select(v => new ProductVariant
            {
                Name = v.Name,
                Price = v.Price,
                Quantity = v.Quantity
            }).ToList() ?? new List<ProductVariant>();

            // Chuyển sang trạng thái Pending (0) để Background worker quét
            product.ApprovalStatus = 0;
            product.RejectReason = null;
            product.IsVisible = false;

            using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                _dbContext.Products.Add(product);
                await _dbContext.SaveChangesAsync();

                if (variants.Any())
                {
                    variants.ForEach(v => v.ProductId = product.Id);
                    _dbContext.ProductVariants.AddRange(variants);
                    await _dbContext.SaveChangesAsync();
                }

                // 2. Chạy duyệt tự động ngay lập tức để bắt lỗi từ cấm
                var review = ProductModerationService.Review(product, variants);
                
                product.ApprovalStatus = review.Status;
                product.RejectReason = review.Reason;
                product.IsVisible = (review.Status == 1); // Chỉ hiện sản phẩm nếu trạng thái là Approved (1)
                
                await _dbContext.SaveChangesAsync();

                // 3. Đồng bộ với ElasticSearch: Chỉ index nếu đã duyệt
                if (product.IsVisible)
                    await _elasticService.IndexProduct(product);
                else
                    await _elasticService.DeleteProduct(product.Id);

                await transaction.CommitAsync();

                // Bắn ID vào Queue quét ngầm
                await _moderationQueue.QueueProductForModerationAsync(product.Id);

                return product;
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<List<Product>> GetApprovedProductsAsync()
        {
            return await _dbContext.Products
                .Include(p => p.Store).ThenInclude(s => s.User)
                .Where(p => p.ApprovalStatus == 1 && p.IsVisible && p.Store.User.Status != UserStatus.Restricted)
                .ToListAsync();
        }

        public async Task<Product> UpdateProductAsync(int productId, UpdateProductRequestDto request)
        {
            var product = await _dbContext.Products
                .Include(p => p.ProductVariants)
                .FirstOrDefaultAsync(p => p.Id == productId);

            if (product == null)
            {
                throw new AppException(Fail.FAIL_GET_PRODUCT);
            }

            // Update basic fields
            product.Name = request.Name;
            product.Description = request.Description;
            product.Tags = request.Tags ?? "";
            product.CategoryId = request.CategoryId;
            product.Images = await ImageHelper.SaveBase64Images(request.Images ?? product.Images, "products", _env.WebRootPath);
            product.Price = request.Price;

            product.StockQuantity = request.StockQuantity;
            product.Weight = request.Weight;
            product.IsAuction = request.IsAuction;
            if (request.IsAuction)
            {
                product.AuctionTime = request.AuctionTime;
            }

            // Lấy danh sách variants hiện tại
            var variants = await _dbContext.ProductVariants.Where(v => v.ProductId == productId).ToListAsync();

            // 2. Chạy duyệt tự động lại với thông tin mới
            var review = ProductModerationService.Review(product, variants);

            product.ApprovalStatus = review.Status;
            product.RejectReason = review.Reason;
            product.IsVisible = (review.Status == 1); // Đồng bộ với logic: Banned thì ẩn

            await _dbContext.SaveChangesAsync();

            // 3. Đồng bộ với ElasticSearch
            if (product.IsVisible)
                await _elasticService.IndexProduct(product);
            else
                await _elasticService.DeleteProduct(product.Id);
            // Đưa vào queue
            await _moderationQueue.QueueProductForModerationAsync(product.Id);

            return product;
        }

        public async Task<ProductVariant> AddVariantAsync(int productId, AddVariantRequestDto request)
        {
            var product = await _dbContext.Products.FindAsync(productId);
            if (product == null)
            {
                throw new AppException(Fail.FAIL_GET_PRODUCT);
            }

            var variant = new ProductVariant
            {
                ProductId = productId,
                Name = request.Name,
                Price = request.Price,
                Quantity = request.Quantity
            };

            // Có thể tăng StockQuantity của Product chính lên
            product.StockQuantity += request.Quantity;

            // Đưa về trạng thái Pending để quét lại
            product.ApprovalStatus = 0;
            product.RejectReason = null;
            product.IsVisible = false;

            using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                _dbContext.ProductVariants.Add(variant);
                _dbContext.Products.Update(product);
                await _dbContext.SaveChangesAsync();
                await transaction.CommitAsync();

                // Đưa vào queue
                await _moderationQueue.QueueProductForModerationAsync(product.Id);

                return variant;
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<ProductVariant> UpdateVariantAsync(int variantId, UpdateVariantRequestDto request)
        {
            var variant = await _dbContext.ProductVariants.FindAsync(variantId);
            //if (variant == null) throw new AppException("không tìm thấy biến thể");

            var product = await _dbContext.Products.FindAsync(variant.ProductId);
            if (product != null)
            {
                // Cập nhật lại tồn kho tổng cho sản phẩm dựa trên sự chênh lệch của biến thể
                product.StockQuantity = (product.StockQuantity - variant.Quantity) + request.Quantity;
                product.ApprovalStatus = 0; // Trở về Pending để kiểm duyệt lại nội dung
                _dbContext.Products.Update(product);
            }

            variant.Name = request.Name;
            variant.Price = request.Price;
            variant.Quantity = request.Quantity;

            _dbContext.ProductVariants.Update(variant);
    
            await _dbContext.SaveChangesAsync();

            if (product != null)
            {
                await _moderationQueue.QueueProductForModerationAsync(product.Id);
            }

            return variant;
        }

        public async Task DeleteVariantAsync(int variantId)
        {
            var variant = await _dbContext.ProductVariants.FindAsync(variantId);
            if (variant == null) return;

            var product = await _dbContext.Products.FindAsync(variant.ProductId);
            if (product != null)
            {
                product.StockQuantity -= variant.Quantity;
                product.ApprovalStatus = 0;
                _dbContext.Products.Update(product);
            }

            _dbContext.ProductVariants.Remove(variant);
            await _dbContext.SaveChangesAsync();

            if (product != null)
            {
                await _moderationQueue.QueueProductForModerationAsync(product.Id);
            }
        }

        public async Task SaveProductWithSearch(Product product)
        {
            using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                // Lưu sản phẩm
                _dbContext.Products.Update(product);
                await _dbContext.SaveChangesAsync();

                // Xóa keywords cũ
                var existing = _dbContext.ProductSearchKeywords.Where(k => k.ProductId == product.Id);
                _dbContext.ProductSearchKeywords.RemoveRange(existing);

                // Tạo keywords mới
                var keywords = Ulti<object>.Tokenize(product.Name, product.Description);
                var entries = keywords.Select(k => new ProductSearchKeyword
                {
                    Keyword = k,
                    ProductId = product.Id
                });

                await _dbContext.ProductSearchKeywords.AddRangeAsync(entries);
                await _dbContext.SaveChangesAsync();

                await transaction.CommitAsync();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<List<ProductResponseDto>> GetBySearchAsync(string input, int page)
        {
            var searchTerms = Ulti<object>.Tokenize(input, "");

            if (!searchTerms.Any()) return new List<ProductResponseDto>();

            IQueryable<int>? matchedProductIdsQuery = null;

            foreach (var term in searchTerms)
            {
                var idsForTerm = _dbContext.ProductSearchKeywords
                                           .Where(k => k.Keyword.StartsWith(term))
                                           .Select(k => k.ProductId);
                
                if (matchedProductIdsQuery == null)
                    matchedProductIdsQuery = idsForTerm;
                else
                    matchedProductIdsQuery = matchedProductIdsQuery.Intersect(idsForTerm);
            }

            if (matchedProductIdsQuery == null) return new List<ProductResponseDto>();

            var result = await _dbContext.Products.AsNoTracking()
                .Include(p => p.Store).ThenInclude(s => s.User)
                .Where(p => matchedProductIdsQuery.Contains(p.Id) && p.Store.User.Status != UserStatus.Restricted)
                .OrderByDescending(p => p.CreatedAt)
                .Skip((page - 1) * 20)
                .Take(20)
                .Select(p => new ProductResponseDto
                {
                    Id = p.Id,
                    Name = p.Name,
                    Thumbnail = p.Images, 
                    DisplayPrice = (p.SalePrice.HasValue && p.SalePrice.Value > 0) ? p.SalePrice.Value : p.Price,

                    IsAuction = p.IsAuction,
                    AuctionTime = p.AuctionTime,
                    StockQuantity = p.StockQuantity,
                    IsPreOrder = p.IsPreOrder,

                    StoreName = p.Store.Name ?? string.Empty,
                    LinkDetail = "api/products/" + p.Id,
                    CreatedAt = p.CreatedAt
                })
                .ToListAsync();

            return result;
        }
        public async Task<List<ProductResponseDto>> GetBySearchThroughRedisAsync(string input, int page)
        {
            string cacheKey = $"search:{input.ToLower().Trim()}:p{page}";

            // 0. L1 CACHE: Lấy trực tiếp từ RAM của App (MemoryCache) - SIÊU NHANH tốn 0ms, không tốn TCP, không allocation
            if (_memoryCache.TryGetValue(cacheKey, out List<ProductResponseDto> localCache))
            {
                return localCache;
            }

            // 1. L2 CACHE: Thử lấy từ Redis lần 1 nếu L1 không có
            var cachedData = await _redisDb.StringGetAsync(cacheKey);
            if (cachedData.HasValue)
            {
                var result = JsonSerializer.Deserialize<List<ProductResponseDto>>(cachedData);
                // Nạp lên L1 Cache để 2000 ông vào sau không phải Parse JSON hay chạy qua Redis nữa
                _memoryCache.Set(cacheKey, result, TimeSpan.FromMinutes(1));
                return result!;
            }

            // 2. Gom Request (Request Collapsing)
            var lazyTask = _cacheTasks.GetOrAdd(cacheKey, key => new Lazy<Task<List<ProductResponseDto>>>(() => 
            {
                return FetchFromDbAndCacheAsync(input, page, key);
            }));

            try 
            {
                // 2000 request giống nhau sẽ chờ chung 1 Task. Khi thằng đi DB xong, CẢ 2000 ông đều có kết quả CÙNG LÚC siêu tốc độ!
                return await lazyTask.Value;
            }
            catch
            {
                _cacheTasks.TryRemove(cacheKey, out _);
                throw;
            }
        }

        private async Task<List<ProductResponseDto>> FetchFromDbAndCacheAsync(string input, int page, string key)
        {
             try
             {
                 var products = await GetBySearchAsync(input, page);
                 if (products != null && products.Any())
                 {
                     await _redisDb.StringSetAsync(key, JsonSerializer.Serialize(products), TimeSpan.FromMinutes(10));
                     // Nạp lên L1 Cache
                     _memoryCache.Set(key, products, TimeSpan.FromMinutes(1));
                 }
                 return products;
             }
             finally
             {
                 // Sau khi xong việc thì xóa bỏ Task để lần sau (khi hết cache) có thể query lại DB bình thường
                 _cacheTasks.TryRemove(key, out _);
             }
        }


        // search engine and recommendation engine
        public async Task<List<Product>> SearchElasticAsync(string keyword)
        {
            var normalizedKeyword = keyword?.Trim().ToLowerInvariant() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(normalizedKeyword))
            {
                return new List<Product>();
            }

            string cacheKey = $"elastic:{normalizedKeyword}";

            var cached = await _redisDb.StringGetAsync(cacheKey);
            if (cached.HasValue)
            {
                return JsonSerializer.Deserialize<List<Product>>(cached) ?? new List<Product>();
            }

            var response = await _elasticService.Search(normalizedKeyword);
            var ids = response.Hits.Select(h => h.Source.Id).Distinct().ToList();

            var products = await _dbContext.Products
                .AsNoTracking()
                .Include(p => p.Store).ThenInclude(s => s.User)
                .Where(p => ids.Contains(p.Id) && p.IsVisible && p.ApprovalStatus == 1 && p.Store.User.Status != UserStatus.Restricted)
                .ToListAsync();

            var map = products.ToDictionary(p => p.Id, p => p);
            var orderedProducts = ids.Where(map.ContainsKey).Select(id => map[id]).ToList();

            await TrackSearchHitProductsAsync(normalizedKeyword, orderedProducts.Select(p => p.Id).ToList());

            await _redisDb.StringSetAsync(cacheKey,
                JsonSerializer.Serialize(orderedProducts),
                TimeSpan.FromMinutes(5));

            return orderedProducts;
        }
        public async Task<List<Product>> GetRecommendedProductsAsync(int userId)
        {
            string cacheKey = $"rec:{userId}";
            var cached = await _redisDb.StringGetAsync(cacheKey);
            if (cached.HasValue)
            {
                return JsonSerializer.Deserialize<List<Product>>(cached);
            }

            var products = await _dbContext.Products
                .OrderByDescending(p => p.CreatedAt)
                .Take(500)
                .ToListAsync();

            var result = products
    .Select(p => new
    {
        Product = p,
        Score = _recommendService.Predict(userId, p.Id)
    })
    .Where(x => x.Score > 0.5f) // 🔥 THÊM DÒNG NÀY
    .OrderByDescending(x => x.Score)
                .Take(20)
                .Select(x => x.Product)
                .ToList();
            await _redisDb.StringSetAsync(
                cacheKey,
                JsonSerializer.Serialize(result),
                TimeSpan.FromMinutes(10));

            return result;
        }
        public async Task<List<Product>> GetTrendingProductsAsync()
        {
            const string cacheKey = "trending:products:7d";

            if (_memoryCache.TryGetValue(cacheKey, out List<Product> cachedProducts))
            {
                return cachedProducts;
            }

            var dailyKeys = Enumerable.Range(0, _trackingOptions.TrendingWindowDays)
                .Select(offset => (RedisKey)TrackingRedisKeys.ProductViewDailyKey(DateTime.UtcNow.Date.AddDays(-offset)))
                .ToArray();

            var existingKeys = new List<RedisKey>();
            foreach (var key in dailyKeys)
            {
                if (await _redisDb.KeyExistsAsync(key))
                {
                    existingKeys.Add(key);
                }
            }

            if (existingKeys.Count == 0)
            {
                return await _dbContext.Products
                    .AsNoTracking()
                    .OrderByDescending(p => p.CreatedAt)
                    .Take(20)
                    .ToListAsync();
            }

            var tempKey = (RedisKey)$"analytics:product:view:tmp:{DateTime.UtcNow:yyyyMMddHHmm}";

            await _redisDb.SortedSetCombineAndStoreAsync(
                SetOperation.Union,
                tempKey,
                existingKeys.ToArray());

            await _redisDb.KeyExpireAsync(tempKey, TimeSpan.FromMinutes(1));

            var topIds = (await _redisDb.SortedSetRangeByRankAsync(
                    tempKey,
                    0,
                    19,
                   StackExchange.Redis.Order.Descending))
                .Select(x => int.TryParse(x, out var id) ? id : 0)
                .Where(id => id > 0)
                .ToList();

            if (topIds.Count == 0)
            {
                return await _dbContext.Products
                    .AsNoTracking()
                    .OrderByDescending(p => p.CreatedAt)
                    .Take(20)
                    .ToListAsync();
            }

            var products = await _dbContext.Products
                .AsNoTracking()
                .Where(p => topIds.Contains(p.Id))
                .ToListAsync();

            var map = products.ToDictionary(p => p.Id, p => p);
            var ordered = topIds.Where(map.ContainsKey).Select(id => map[id]).ToList();

            _memoryCache.Set(cacheKey, ordered, TimeSpan.FromSeconds(30));
            return ordered;
        }
        public async Task<List<Product>> GetProductsByIdsAsync(List<int> ids)
        {
            return await _dbContext.Products
                .Where(p => ids.Contains(p.Id))
                .ToListAsync();
        }

        public async Task<List<Product>> GetAllProductsAsync()
        {
            return await _dbContext.Products.Include(p => p.Store).ToListAsync();
        }

        public async Task<List<Product>> GetAdminProductsAsync(int? status, int? categoryId)
        {
            IQueryable<Product> query = _dbContext.Products
                .Include(p => p.Store)
                .Include(p => p.Category)
                .AsNoTracking();

            if (status.HasValue)
            {
                query = query.Where(p => p.ApprovalStatus == status.Value);
            }

            if (categoryId.HasValue)
            {
                query = query.Where(p => p.CategoryId == categoryId.Value);
            }

            return await query.OrderByDescending(p => p.CreatedAt).ToListAsync();
        }

        public async Task UpdateProductStatusAsync(int productId, int status, string reason)
        {
            var product = await _dbContext.Products.FindAsync(productId);
            if (product == null) throw new AppException(Fail.FAIL_GET_PRODUCT);

            product.ApprovalStatus = status;
            product.RejectReason = reason;
            product.IsVisible = (status == 1); // Approved (1) thì hiện, các trạng thái khác thì ẩn

            _dbContext.Products.Update(product);
            await _dbContext.SaveChangesAsync();

            // Cập nhật lại index trên ElasticSearch: Nếu ban thì xóa khỏi index, nếu unban thì index lại
            if (product.IsVisible)
                await _elasticService.IndexProduct(product);
            else
                await _elasticService.DeleteProduct(productId);
        }

        public async Task DeleteProductAsync(int productId)
        {
            using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                var product = await _dbContext.Products
                    .Include(p => p.ProductVariants)
                    .FirstOrDefaultAsync(p => p.Id == productId);

                if (product == null) throw new AppException(Fail.FAIL_GET_PRODUCT);

                // Xóa variants trước
                if (product.ProductVariants != null && product.ProductVariants.Any())
                {
                    _dbContext.ProductVariants.RemoveRange(product.ProductVariants);
                }

                // Xóa sản phẩm
                _dbContext.Products.Remove(product);
                await _dbContext.SaveChangesAsync();

                // Xóa khỏi ElasticSearch
                await _elasticService.DeleteProduct(productId);

                await transaction.CommitAsync();
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<List<Product>> GetHybridRecommend(int userId)
        {
            var rec = await GetRecommendedProductsAsync(userId);

            if (rec == null || rec.Count < 5)
            {
                var trending = await GetTrendingProductsAsync(); // bạn đã có sẵn
                rec.AddRange(trending);
            }

            return rec
                .GroupBy(p => p.Id)
                .Select(g => g.First())
                .Take(20)
                .ToList();
        }

        public async Task<List<ProductSuggestionDto>> GetProductSuggestionsAsync(string query, int size = 10)
        {
            var normalized = query?.Trim().ToLowerInvariant() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(normalized))
            {
                return new List<ProductSuggestionDto>();
            }

            var cappedSize = Math.Clamp(size, 1, 20);
            var prefixPattern = $"{normalized}%";
            var since = DateTime.UtcNow.AddDays(-30);

            var candidates = await _dbContext.Products
                .AsNoTracking()
                .Where(p => p.IsVisible && p.ApprovalStatus == 1 && EF.Functions.Like(p.Name.ToLower(), prefixPattern))
                .Select(p => new
                {
                    p.Id,
                    p.Name,
                    p.Images,
                    p.Price,
                    p.SalePrice
                })
                .Take(200)
                .ToListAsync();

            if (candidates.Count == 0)
            {
                return new List<ProductSuggestionDto>();
            }

            var candidateIds = candidates.Select(x => x.Id.ToString()).ToHashSet();

            var escapedPrefix = normalized.Replace("\"", "\\\"");
            var keywordPattern = $"%\"keyword\":\"{escapedPrefix}%";

            var searchSignals = await _dbContext.TrackingLogs
                .AsNoTracking()
                .Where(t =>
                    t.CreatedAt >= since &&
                    t.EventType == TrackingEventType.SEARCH_HIT_PRODUCT &&
                    t.EntityType == "product" &&
                    t.EntityId != null &&
                    candidateIds.Contains(t.EntityId) &&
                    t.Metadata != null &&
                    EF.Functions.Like(t.Metadata, keywordPattern))
                .GroupBy(t => t.EntityId!)
                .Select(g => new { EntityId = g.Key, Count = g.Count() })
                .ToListAsync();

            var purchaseSignals = await _dbContext.TrackingLogs
                .AsNoTracking()
                .Where(t =>
                    t.CreatedAt >= since &&
                    t.EventType == TrackingEventType.PURCHASE &&
                    t.EntityType == "product" &&
                    t.EntityId != null &&
                    candidateIds.Contains(t.EntityId))
                .GroupBy(t => t.EntityId!)
                .Select(g => new { EntityId = g.Key, Count = g.Count() })
                .ToListAsync();

            var searchMap = searchSignals
                .Select(x => new
                {
                    Parsed = int.TryParse(x.EntityId, out var id) ? (int?)id : null,
                    x.Count
                })
                .Where(x => x.Parsed.HasValue)
                .ToDictionary(x => x.Parsed!.Value, x => x.Count);

            var purchaseMap = purchaseSignals
                .Select(x => new
                {
                    Parsed = int.TryParse(x.EntityId, out var id) ? (int?)id : null,
                    x.Count
                })
                .Where(x => x.Parsed.HasValue)
                .ToDictionary(x => x.Parsed!.Value, x => x.Count);

            var totalSearch = Math.Max(searchMap.Values.Sum(), 1);
            var totalPurchase = Math.Max(purchaseMap.Values.Sum(), 1);

            var suggestions = candidates
                .Select(c =>
                {
                    var searchCount = searchMap.TryGetValue(c.Id, out var s) ? s : 0;
                    var purchaseCount = purchaseMap.TryGetValue(c.Id, out var p) ? p : 0;

                    var searchShare = (double)searchCount / totalSearch;
                    var purchaseShare = (double)purchaseCount / totalPurchase;
                    var score = (0.4 * searchShare) + (0.6 * purchaseShare);

                    if (searchCount == 0 && purchaseCount == 0)
                    {
                        score = 0.000001;
                    }

                    return new ProductSuggestionDto
                    {
                        ProductId = c.Id,
                        Name = c.Name,
                        Thumbnail = c.Images ?? string.Empty,
                        DisplayPrice = (c.SalePrice.HasValue && c.SalePrice.Value > 0) ? c.SalePrice.Value : c.Price,
                        SearchCount = searchCount,
                        PurchaseCount = purchaseCount,
                        Score = score
                    };
                })
                .OrderByDescending(x => x.Score)
                .ThenByDescending(x => x.PurchaseCount)
                .ThenByDescending(x => x.SearchCount)
                .ThenBy(x => x.Name)
                .Take(cappedSize)
                .ToList();

            return suggestions;
        }

        private async Task TrackSearchHitProductsAsync(string normalizedKeyword, List<int> productIds)
        {
            if (string.IsNullOrWhiteSpace(normalizedKeyword) || productIds.Count == 0)
            {
                return;
            }

            var topProductIds = productIds.Take(10).ToList();
            var position = 1;

            foreach (var productId in topProductIds)
            {
                try
                {
                    await _trackingService.PushAsync(
                        TrackingEventType.SEARCH_HIT_PRODUCT,
                        "product",
                        productId.ToString(),
                        new
                        {
                            keyword = normalizedKeyword,
                            position
                        });
                }
                catch
                {
                }

                position++;
            }
        }
    }
}
