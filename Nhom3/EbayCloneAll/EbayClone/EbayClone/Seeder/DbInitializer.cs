using EbayClone.Model;
using EbayClone.Constants;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace EbayClone.Seeder
{
    public class DbInitializer
    {
        public static async Task SeedAsync(SQLServerDBContext context, IWebHostEnvironment env)
        {
            // 1. Users
            List<User> users = new();
            if (!context.Users.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "users.json");
                users = LoadJson<List<User>>(path);
                context.Users.AddRange(users);
                await context.SaveChangesAsync();
            }
            else users = await context.Users.ToListAsync();

            // 2. Stores (Map UserId by index if needed, but here we assume fixed IDs for simplicity or map them)
            List<Store> stores = new();
            if (!context.Stores.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "stores.json");
                var storeDTOs = LoadJson<List<StoreDTO>>(path);
                stores = storeDTOs.Select(d => new Store
                {
                    Name = d.Name,
                    AvatarUrl = d.AvatarUrl,
                    BackGroundUrl = d.BackGroundUrl,
                    isOfficial = d.IsOfficial,
                    UserId = users[Math.Min(d.UserId - 1, users.Count - 1)].Id, // Robust mapping
                    CreatedAt = d.CreatedAt
                }).ToList();
                context.Stores.AddRange(stores);
                await context.SaveChangesAsync();
            }
            else stores = await context.Stores.ToListAsync();

            // 3. Categories
            List<Category> categories = new();
            if (!context.Categories.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "categories.json");
                categories = LoadJson<List<Category>>(path);
                context.Categories.AddRange(categories);
                await context.SaveChangesAsync();
            }
            else categories = await context.Categories.ToListAsync();

            // 4. Branches
            List<Branch> branches = new();
            if (!context.Branches.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "branches.json");
                branches = LoadJson<List<Branch>>(path);
                context.Branches.AddRange(branches);
                await context.SaveChangesAsync();
            }
            else branches = await context.Branches.ToListAsync();

            // 5. Products (CRITICAL MAPPING)
            List<Product> products = new();
            if (!context.Products.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "products.json");
                var productDTOs = LoadJson<List<ProductDTO>>(path);
                products = productDTOs.Select(d => new Product
                {
                    Name = d.Name,
                    Description = d.Description,
                    Tags = d.Tags,
                    IsAuction = d.IsAuction,
                    AuctionTime = d.AuctionTime,
                    Images = d.Images,
                    Video = d.Video,
                    Origin = d.Origin,
                    Material = d.Material,
                    Gender = d.Gender,
                    MinOrderQuantity = d.MinOrderQuantity,
                    MaxOrderQuantity = d.MaxOrderQuantity,
                    StockQuantity = d.StockQuantity,
                    HasSizeConversion = d.HasSizeConversion,
                    Price = d.Price,
                    SalePrice = d.SalePrice,
                    HasMultiplePriceRanges = d.HasMultiplePriceRanges,
                    Weight = d.Weight,
                    Dimensions = d.Dimensions,
                    IsPreOrder = d.IsPreOrder,
                    ApprovalStatus = d.ApprovalStatus,
                    RejectReason = d.RejectReason,
                    IsVisible = d.IsVisible,
                    // Automated Mapping using IDs from JSON as 1-based indices
                    CategoryId = categories[Math.Min(d.CategoryId - 1, categories.Count - 1)].Id,
                    StoreId = stores[Math.Min(d.StoreId - 1, stores.Count - 1)].Id,
                    BranchId = branches[Math.Min(d.BranchId - 1, branches.Count - 1)].Id,
                    CreatedAt = d.CreatedAt
                }).ToList();
                context.Products.AddRange(products);
                await context.SaveChangesAsync();
            }
            else products = await context.Products.ToListAsync();

            // 5b. Auctions (3 auction products: ROG Strix G15, Legion 5 Pro, HP Omen 16)
            if (!context.Auctions.Any())
            {
                // 0-based indices of IsAuction=true products in products list
                var auctionProductIndices = new[] { 5, 8, 13 };
                var startPrices   = new[] { 15_000_000m, 18_000_000m, 16_000_000m };
                var stepPrices    = new[] {    500_000m,    500_000m,    500_000m };

                var startTime = new DateTime(2026, 3, 26, 0, 0, 0, DateTimeKind.Utc);
                var endTime   = new DateTime(2026, 3, 28, 23, 59, 59, DateTimeKind.Utc);

                var auctions = auctionProductIndices.Select((prodIdx, i) => new Auction
                {
                    ProductId    = products[Math.Min(prodIdx, products.Count - 1)].Id,
                    StartPrice   = startPrices[i],
                    CurrentPrice = startPrices[i],
                    StepPrice    = stepPrices[i],
                    StartTime    = startTime,
                    EndTime      = endTime,
                    Status       = AuctionStatus.Active,   // = 1
                    WinnerId     = null,
                }).ToList();

                context.Auctions.AddRange(auctions);
                await context.SaveChangesAsync();
            }


            if (!context.ProductVariants.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "variants.json");
                var variantDTOs = LoadJson<List<VariantDTO>>(path);
                var variants = variantDTOs.Select(d => new ProductVariant
                {
                    Name = d.Name,
                    Price = d.Price,
                    Quantity = d.Quantity,
                    ProductId = products[Math.Min(d.ProductId - 1, products.Count - 1)].Id // Map by Index
                }).ToList();
                context.ProductVariants.AddRange(variants);
                await context.SaveChangesAsync();
            }
            // Cart
            List<Cart> carts = new();

            if (!context.Carts.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "carts.json");
                var cartDTOs = LoadJson<List<CartDTO>>(path) ?? new List<CartDTO>();

                carts = cartDTOs.Select(d => new Cart
                {
                    BuyerId = users.Count > 0 ? users[Math.Max(0, Math.Min(d.BuyerId - 1, users.Count - 1))].Id : 0
                }).Where(c => c.BuyerId > 0).ToList();

                context.Carts.AddRange(carts);
                await context.SaveChangesAsync();
            }
            else carts = await context.Carts.ToListAsync();

            // 10. CartItems
            if (!context.CartItems.Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "cart_items.json");
                var itemDTOs = LoadJson<List<CartItemDTO>>(path) ?? new List<CartItemDTO>();

                var variants = await context.ProductVariants.ToListAsync();

                var items = itemDTOs.Select(d => new CartItem
                {
                    CartId = carts.Count > 0 ? carts[Math.Max(0, Math.Min(d.CartId - 1, carts.Count - 1))].Id : 0,
                    ProductVariantId = variants.Count > 0 ? variants[Math.Max(0, Math.Min(d.ProductVariantId - 1, variants.Count - 1))].Id : 0,
                    Quantity = d.Quantity > 0 ? d.Quantity : 1,
                    isActive = d.isActives == 1,
                }).Where(ci => ci.CartId > 0 && ci.ProductVariantId > 0).ToList();

                context.CartItems.AddRange(items);
                await context.SaveChangesAsync();
            }

            // 7. ReputationActions
            if (!context.Set<ReputationAction>().Any())
            {
                var path = Path.Combine(env.ContentRootPath, "Seeder", "reputation-actions.json");
                var reputationDTOs = LoadJson<List<ReputationDTO>>(path);
                var actions = reputationDTOs.Select(d => new ReputationAction
                {
                    ProductId = products[Math.Min(d.ProductId - 1, products.Count - 1)].Id,
                    Action = d.Action,
                    ScoreChange = d.ScoreChange,
                    Reason = d.Reason,
                    CreatedAt = d.CreatedAt,
                    CreatedByUserId = users[Math.Min((d.CreatedByUserId ?? 1) - 1, users.Count - 1)].Id
                }).ToList();
                context.Set<ReputationAction>().AddRange(actions);
                await context.SaveChangesAsync();
            }

            // 8. Orders, Shipping, Payments (Already using mapping)
            if (!context.Orders.Any())
            {
                var shipPath = Path.Combine(env.ContentRootPath, "Seeder", "shipping_infors.json");
                var shipDTOs = LoadJson<List<ShippingInforDTO>>(shipPath);
                var shippings = shipDTOs.Select(d => new ShippingInfor
                {
                    Carrier = d.Carrier, TrackingNumber = d.TrackingNumber, Status = d.Status,
                    EstimatedArrival = (d.EstimatedArrival == DateTime.MinValue) ? null : d.EstimatedArrival, 
                    StartDate = (d.StartDate == DateTime.MinValue) ? null : d.StartDate,
                    ArrivalDate = (d.ArrivalDate == DateTime.MinValue) ? null : d.ArrivalDate, 
                    ShipperImage = d.ShipperImage
                }).ToList();
                context.ShippingInfors.AddRange(shippings);
                await context.SaveChangesAsync();

                var orderPath = Path.Combine(env.ContentRootPath, "Seeder", "orders.json");
                var orders = LoadJson<List<Order>>(orderPath); // SellerId/BuyerId in JSON are hardcoded, mapping them now
                foreach(var o in orders) {
                    o.SellerId = users[Math.Min(o.SellerId - 1, users.Count - 1)].Id;
                    o.BuyerId = users[Math.Min(o.BuyerId - 1, users.Count - 1)].Id;
                }
                context.Orders.AddRange(orders);
                await context.SaveChangesAsync();

                // 3. Seed OrderItems with mapped IDs
                var itemPath = Path.Combine(env.ContentRootPath, "Seeder", "orderitems.json");
                var itemDTOs = LoadJson<List<OrderItemDTO>>(itemPath);
                
                // Load all variants to memory for index-based mapping
                var variants = await context.ProductVariants.ToListAsync();

                var items = itemDTOs.Select(d => new OrderItem
                {
                    OrderId = orders[Math.Min(d.OrderIndex, orders.Count - 1)].Id,
                    ProductId = products[Math.Max(0, Math.Min(d.ProductId - 1, products.Count - 1))].Id,
                    // Map ProductVariantId by index from JSON if provided
                    ProductVariantId = d.VariantIndex.HasValue && variants.Count > 0 
                        ? variants[Math.Min(d.VariantIndex.Value, variants.Count - 1)].Id 
                        : null,
                    Quantity = d.Quantity > 0 ? d.Quantity : 1, // Default to 1 if not specified
                    UnitPriceRoot = d.UnitPriceRoot, UnitPrice = d.UnitPrice,
                    ShipFeeRoot = d.ShipFeeRoot, ShipFee = d.ShipFee,
                    // Map ShippingInforId from JSON index (1-based)
                    ShippingInforId = shippings[Math.Max(0, Math.Min(d.ShippingInforId - 1, shippings.Count - 1))].Id,
                    Status = d.Status, Comment = d.Comment
                }).ToList();
                context.OrderItems.AddRange(items);
                await context.SaveChangesAsync();

                var payPath = Path.Combine(env.ContentRootPath, "Seeder", "payments.json");
                var payDTOs = LoadJson<List<PaymentDTO>>(payPath);
                var payments = payDTOs.Select(d => new Payment
                {
                    OrderId = orders[Math.Min(d.OrderIndex, orders.Count - 1)].Id,
                    Status = d.Status, 
                    Amount = d.Amount, 
                    PaidAt = (d.PaidAt == DateTime.MinValue) ? null : d.PaidAt, 
                    Method = d.Method
                }).ToList();
                context.Payments.AddRange(payments);
                await context.SaveChangesAsync();

                await context.SaveChangesAsync();
                
                // 4. Seed Disputes
                var disputePath = Path.Combine(env.ContentRootPath, "Seeder", "disputes.json");
                if (File.Exists(disputePath))
                {
                    var disputeDTOs = LoadJson<List<DisputeDTO>>(disputePath);
                    var disputes = disputeDTOs.Select(d => new Dispute
                    {
                        OrderId = orders[Math.Min(d.OrderIndex, orders.Count - 1)].Id,
                        RaisedById = users[Math.Min(d.RaisedById - 1, users.Count - 1)].Id,
                        Reason = d.Reason,
                        Description = d.Description,
                        Status = d.Status,
                        CreateAt = d.CreateAt
                    }).ToList();
                    context.Disputes.AddRange(disputes);
                    await context.SaveChangesAsync();
                }
            }

            // 11. Feedbacks (13 fake feedbacks)
            if (!context.Set<Feedback>().Any())
            {
                var topics = new[] { FeedbackTopic.Shopping, FeedbackTopic.Selling, FeedbackTopic.Payment, FeedbackTopic.Account, FeedbackTopic.Other };
                var random = new Random(123); // Fixed seed
                var comments = new[]
                {
                    "Trải nghiệm mua sắm tuyệt vời, rất hài lòng với quy trình.",
                    "Ứng dụng dùng khá mượt, giao diện cũng thân thiện.",
                    "Giao hàng nhanh chóng và hệ thống thanh toán tiện lợi.",
                    "Sản phẩm rất tốt nhưng cần cải thiện phần theo dõi đơn hàng.",
                    "Chất lượng sản phẩm ổn định, đúng như mô tả trên app.",
                    "Rất đáng tin cậy. Tôi đã mua được nhiều món ưng ý trên này.",
                    "Tính năng đấu giá hoạt động cực kỳ mượt mà, nhiều sản phẩm hiếm!",
                    "Shop chuẩn bị hàng siêu nhanh, shipper thân thiện.",
                    "Dịch vụ chăm sóc khách hàng cực kỳ tận tâm, duyệt!",
                    "Giao diện tổng quát rất hiện đại, tôi đã giới thiệu cho bạn bè.",
                    "Săn sale được giá hời, thanh toán qua thẻ mượt không bị lỗi.",
                    "Nhiều sản phẩm đa dạng, tính năng so sánh giá tốt.",
                    "Một trong những sàn thương mại tốt nhất tôi từng sử dụng."
                };

                var ratings = new[] { 5, 4, 5, 3, 5, 5, 5, 4, 5, 4, 5, 4, 5 };

                var feedbacks = new List<Feedback>();
                for (int i = 0; i < 13; i++)
                {
                    feedbacks.Add(new Feedback
                    {
                        UserId = users.Count > 0 ? users[random.Next(users.Count)].Id : (int?)null,
                        Rating = ratings[i],
                        Topic = topics[random.Next(topics.Length)],
                        Comment = comments[i],
                        CreatedAtUtc = DateTime.UtcNow.AddDays(-random.Next(1, 30)).AddHours(-random.Next(1, 24))
                    });
                }

                context.Set<Feedback>().AddRange(feedbacks);
                await context.SaveChangesAsync();
            }
        }

        private static T LoadJson<T>(string path)
        {
            if (!File.Exists(path)) return default;
            var json = File.ReadAllText(path);
            return JsonSerializer.Deserialize<T>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
        }

        // DTOs for robust mapping
        private class StoreDTO {
            public string Name { get; set; }
            public string AvatarUrl { get; set; }
            public string BackGroundUrl { get; set; }
            public int UserId { get; set; }
            public bool IsOfficial { get; set; }
            public DateTime CreatedAt { get; set; }
        }

        private class ProductDTO {
            public string Name { get; set; }
            public string Description { get; set; }
            public string Tags { get; set; }
            public int CategoryId { get; set; }
            public int StoreId { get; set; }
            public bool IsAuction { get; set; }
            public DateTime? AuctionTime { get; set; }
            public string Images { get; set; }
            public string Video { get; set; }
            public int BranchId { get; set; }
            public string Origin { get; set; }
            public string Material { get; set; }
            public string Gender { get; set; }
            public int MinOrderQuantity { get; set; }
            public int MaxOrderQuantity { get; set; }
            public int StockQuantity { get; set; }
            public bool HasSizeConversion { get; set; }
            public decimal Price { get; set; }
            public decimal? SalePrice { get; set; }
            public bool HasMultiplePriceRanges { get; set; }
            public double Weight { get; set; }
            public string Dimensions { get; set; }
            public bool IsPreOrder { get; set; }
            public int ApprovalStatus { get; set; }
            public string RejectReason { get; set; }
            public bool IsVisible { get; set; }
            public DateTime CreatedAt { get; set; }
        }

        private class VariantDTO {
            public int ProductId { get; set; }
            public string Name { get; set; }
            public decimal Price { get; set; }
            public int Quantity { get; set; }
        }

        private class ReputationDTO {
            public int ProductId { get; set; }
            public string Action { get; set; }
            public int ScoreChange { get; set; }
            public string Reason { get; set; }
            public DateTime CreatedAt { get; set; }
            public int? CreatedByUserId { get; set; }
        }

        private class OrderItemDTO {
            public int OrderIndex { get; set; }
            public int ProductId { get; set; }
            public int? VariantIndex { get; set; }
            public int Quantity { get; set; }
            public decimal UnitPriceRoot { get; set; }
            public decimal UnitPrice { get; set; }
            public decimal ShipFeeRoot { get; set; }
            public decimal ShipFee { get; set; }
            public int ShippingInforId { get; set; } // Matches JSON
            public int Status { get; set; }
            public string Comment { get; set; }
        }

        private class ShippingInforDTO {
            public string Carrier { get; set; }
            public string TrackingNumber { get; set; }
            public int Status { get; set; }
            public DateTime? EstimatedArrival { get; set; }
            public DateTime? StartDate { get; set; }
            public DateTime? ArrivalDate { get; set; }
            public string ShipperImage { get; set; }
        }

        private class PaymentDTO {
            public int OrderIndex { get; set; }
            public string Status { get; set; }
            public decimal Amount { get; set; }
            public DateTime? PaidAt { get; set; }
            public string Method { get; set; }
        }
        private class CartDTO
        {
            public int BuyerId { get; set; }   
        }

        private class CartItemDTO
        {
            public int CartId { get; set; } 
            public int ProductVariantId { get; set; }
            public int Quantity { get; set; }
            public int isActives { get; set; }
        }

        private class DisputeDTO
        {
            public int OrderIndex { get; set; }
            public int RaisedById { get; set; }
            public string Reason { get; set; }
            public string Description { get; set; }
            public string Status { get; set; }
            public DateTime CreateAt { get; set; }
        }
    }
}


