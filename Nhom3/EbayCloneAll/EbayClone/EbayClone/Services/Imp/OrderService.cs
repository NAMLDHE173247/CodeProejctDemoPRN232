using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.common;
using EbayClone.dto.OrderManagement.request;
using EbayClone.dto.OrderManagement.response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Queue;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Internal;
using EbayClone.Enums;

namespace EbayClone.Services.Imp
{
    public class OrderService : IOrderService
    {
        private readonly SQLServerDBContext _dbContext;
        private readonly NotificationChannelQueue _notificationQueue;

        public OrderService(SQLServerDBContext dbContext, NotificationChannelQueue notificationQueue)
        {
            _dbContext = dbContext;
            _notificationQueue = notificationQueue;
        }
        public async Task<List<Order>> FilterOrderAsync(OrderSearchDto dto, int userid)
        {
            if (dto.minPrice > dto.maxPrice) {
                throw new AppException(Constants.Fail.MIN_PRICE_GREATER_MAX_VALUE);
            }
            if(dto.minPrice < 0 || dto.maxPrice < 0)
            {
                throw new AppException(Constants.Fail.PRICE_LESS_THAN_0);
            }
            if (dto.fromDate.HasValue && dto.toDate.HasValue && dto.fromDate > dto.toDate)
            {
                throw new AppException(Constants.Fail.FROM_DATE_AFTER_TO_DATE);
            }
            IQueryable<Order> query = _dbContext.Orders.AsNoTracking().Where(o => o.BuyerId == userid || o.SellerId == userid);
            if (!string.IsNullOrEmpty(dto.Keyword))
            {
                var keyword = dto.Keyword.Trim();
                query = query.Where(
                    o => o.Buyer.Name.Contains(keyword)
                    || o.Seller.Name.Contains(keyword)
                    || o.VoucherApply.Contains(keyword)
                    );
            }
            if(dto.minPrice.HasValue)
            {
                query = query.Where(o => o.Total > dto.minPrice.Value);
            }
            if (dto.maxPrice.HasValue)
            {
                query = query.Where(o => o.Total < dto.maxPrice.Value);
            }
            if (dto.fromDate.HasValue && dto.toDate.HasValue)
            {
                var from = dto.fromDate.Value.ToDateTime(TimeOnly.MinValue);
                var to = dto.toDate.Value.ToDateTime(TimeOnly.MaxValue);

                query = query.Where(o => o.Date >= from && o.Date <= to);
            }
            else
            {
                if (dto.fromDate.HasValue)
                {
                    var from = dto.fromDate.Value.ToDateTime(TimeOnly.MinValue);
                    query = query.Where(o => o.Date >= from);
                }

                if (dto.toDate.HasValue)
                {
                    var to = dto.toDate.Value.ToDateTime(TimeOnly.MaxValue);
                    query = query.Where(o => o.Date <= to);
                }
            }
            return await query.ToListAsync();

        }

        public async Task<List<OrderResponseDto>> GetAllOrderAsync()
        {
            List<Order> orders = await _dbContext.Orders.Include(s => s.Seller).Include(b => b.Buyer).ToListAsync();
            return orders.Select(OrderMapper.ToOrderResponseDto).ToList();
        }

        public async Task<OrderResponseDto> GetOrderByIdAsync(int orderId)
        {
            Order order = await _dbContext.Orders
                .Include(s => s.Seller)
                .Include(b => b.Buyer)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null)
            {
                throw new AppException(Constants.Fail.FAIL_GET_ORDER);
            }
            return OrderMapper.ToOrderResponseDto(order);
        }

        public async Task<List<OrderResponseDto>> GetOrdersAwaitingConfirmation(int userId)
        {
            var orders = await _dbContext.Orders
                .Include(o => o.OrderItems)
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.BuyerId == userId && o.Status == (int)OrderStatus.AwaitingConfirm) // Status 2 = Shipping/Awaiting Confirmation
                .OrderByDescending(o => o.Date)
                .ToListAsync();

            return await MapOrdersWithDisputesAsync(orders);
        }

        public async Task<List<OrderResponseDto>> GetOrdersHistory(int userId)
        {
            var orders = await _dbContext.Orders
                .Include(o => o.OrderItems)
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.BuyerId == userId) // All statuses for history
                .OrderByDescending(o => o.Date)
                .ToListAsync();

            return await MapOrdersWithDisputesAsync(orders);
        }

        public async Task<OrderConfirmDetailResponse> GetOrderConfirmDetail(int orderId, int userId)
        {
            var order = await _dbContext.Orders
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.Id == orderId && (o.BuyerId == userId || o.SellerId == userId))
                .FirstOrDefaultAsync();

            if (order == null)
            {
                throw new AppException(Constants.Fail.ORDER_NOT_FOUND_FOR_USER);
            }

            return await MapToDetailResponse(order);
        }

        public async Task<AdminOrderDetailResponse> GetOrderConfirmDetailForAdmin(int orderId)
        {
            var order = await _dbContext.Orders
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.Id == orderId)
                .FirstOrDefaultAsync();

            if (order == null)
            {
                throw new AppException(Constants.Fail.ORDER_NOT_FOUND_FOR_USER);
            }

            var orderItems = await _dbContext.OrderItems
                .Include(o => o.Product).ThenInclude(p => p.Store)
                .Include(o => o.ProductVariant)
                .Include(o => o.ShippingInfor)
                .Where(o => o.OrderId == orderId)
                .ToListAsync();

            return AdminOrderMapper.ToAdminOrderDetailResponse(order, orderItems);
        }

        public async Task<OrderConfirmDetailResponse> ConfirmOrderReceipt(int orderId, int userId)
        {
            var order = await _dbContext.Orders
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.Id == orderId && o.BuyerId == userId)
                .FirstOrDefaultAsync();

            if (order == null)
            {
                throw new AppException(Constants.Fail.ORDER_NOT_FOUND_FOR_USER);
            }

            if (order.Status == (int) OrderStatus.Completed)
            {
                throw new AppException(Constants.Fail.ORDER_ALREADY_COMPLETED);
            }

            if (order.Status >= (int)OrderStatus.Completed && order.Status <= (int)OrderStatus.CanceledByAdmin)
            {
                throw new AppException(Constants.Fail.ORDER_ALREADY_COMPLETED);
            }
            // Allow confirmation from any active status (1, 2, 3, 4, 5)
            // If the order was not yet shipped, we can skip straight to Completed

            order.Status = (int) OrderStatus.Completed;
            order.CompletedDate = DateTime.Now;
            _dbContext.Orders.Update(order);
            await _dbContext.SaveChangesAsync();

            // Gửi thông báo + email xác nhận cho Buyer và Seller
            await _notificationQueue.QueueNotificationAsync(new NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { order.BuyerId, order.SellerId },
                Title = NotificationTemplates.OrderConfirmedTitle,
                Content = NotificationTemplates.FormatMessage(NotificationTemplates.OrderConfirmedContent, order.Id),
                SendEmail = true
            });

            return await MapToDetailResponse(order);
        }

        private async Task<OrderConfirmDetailResponse> MapToDetailResponse(Order order)
        {
            var orderItems = await _dbContext.OrderItems
                .Include(oi => oi.Product)
                    .ThenInclude(p => p.Store)
                .Include(oi => oi.ProductVariant)
                .Include(oi => oi.ShippingInfor)
                .Where(oi => oi.OrderId == order.Id)
                .ToListAsync();

            return OrderMapper.ToConfirmDetailResponse(order, orderItems);
        }

        public async Task<List<OrderResponseDto>> GetPendingOrdersForSeller(int sellerId)
        {
            var orders = await _dbContext.Orders
                .Include(o => o.OrderItems)
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.SellerId == sellerId && (o.Status == (int)OrderStatus.AwaitingConfirm || o.Status == (int)OrderStatus.PendingPayment))
                .OrderByDescending(o => o.Date)
                .ToListAsync();

            return await MapOrdersWithDisputesAsync(orders);
        }

        public async Task<OrderConfirmDetailResponse> ConfirmOrderShipping(int orderId, int sellerId)
        {
            var order = await _dbContext.Orders
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.Id == orderId && o.SellerId == sellerId)
                .FirstOrDefaultAsync();

            if (order == null)
            {
                throw new AppException(Constants.Fail.ORDER_NOT_FOUND_FOR_USER);
            }

            if (order.Status != (int) OrderStatus.AwaitingConfirm)
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 452, "Order is not in a state to be confirmed for shipping.");
            }
            // Release Revenue to Top Rated Seller
            var store = await _dbContext.Stores.FirstOrDefaultAsync(s => s.UserId == sellerId);
            if (store != null && store.IsTopRated == true)
            {
                order.IsRelease = true;
                decimal commissionRate = order.CommissionFee ?? 0.05m;
                decimal releaseAmount = order.Total - (commissionRate * order.Total);
                store.Revenue += releaseAmount;
                _dbContext.Stores.Update(store);
            }

            order.Status =  (int) OrderStatus.GoodPreparation; 
            order.EstimatedShipDate = order.Date.AddDays(4);
            order.EstimatedArrivalDate = order.Date.AddDays(10);
            _dbContext.Orders.Update(order);
            await _dbContext.SaveChangesAsync();

            return await MapToDetailResponse(order);
        }
        public async Task<OrderConfirmDetailResponse> ConfirmOrderShipped(int orderId, int sellerId)
        {
            var order = await _dbContext.Orders
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.Id == orderId && o.SellerId == sellerId)
                .FirstOrDefaultAsync();

            if (order == null)
            {
                throw new AppException(Constants.Fail.ORDER_NOT_FOUND_FOR_USER);
            }

            if (order.Status != (int)OrderStatus.GoodPreparation)
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 452, "Order");
            }

            order.Status = (int) OrderStatus.Shipped;
            order.TrackingNumber = "N/A";
            order.ActualShipDate = DateTime.Now;
            _dbContext.Orders.Update(order);
            await _dbContext.SaveChangesAsync();

            return await MapToDetailResponse(order);
        }
        public static string GenerateCode()
        {
            Random rnd = new Random();
            long number = (long)(rnd.NextDouble() * 1_000_000_000_000_000); // 15 số
            return $"UPAAB{number:D15}";
        }

        public async Task<OrderConfirmDetailResponse> CancelOrderBySeller(int orderId, int sellerId)
        {
            var order = await _dbContext.Orders
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.ProductVariant)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.Product)
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.Id == orderId && o.SellerId == sellerId)
                .FirstOrDefaultAsync();

            if (order == null)
            {
                throw new AppException(Constants.Fail.ORDER_NOT_FOUND_FOR_USER);
            }

            if (order.Status != (int)OrderStatus.AwaitingConfirm)
            {
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 452, "Only orders in 'Awaiting Confirmation' status can be declined by the seller.");
            }

            // Restore product quantity
            if (order.OrderItems != null)
            {
                foreach (var item in order.OrderItems)
                {
                    if (item.ProductVariant != null)
                    {
                        item.ProductVariant.Quantity += item.Quantity;
                    }
                    if (item.Product != null)
                    {
                        item.Product.StockQuantity += item.Quantity;
                    }
                }
            }

            order.Status = (int)OrderStatus.CanceledBySeller;
            await _notificationQueue.QueueNotificationAsync(new NotificationMessage
            {
                TargetUserIds = new List<int> { order.Buyer.Id },
                Title = NotificationTemplates.OrderPlacedBuyerTitle,
                Content = NotificationTemplates.FormatMessage(NotificationTemplates.OrderPlacedBuyerContent, order.Id, order.Total),
                SendEmail = true
            });
            _dbContext.Orders.Update(order);
            await _dbContext.SaveChangesAsync();

            return await MapToDetailResponse(order);
        }

        public async Task<List<OrderResponseDto>> GetSellerOrdersHistory(int sellerId)
        {
            var orders = await _dbContext.Orders
                .Include(o => o.OrderItems)
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .Where(o => o.SellerId == sellerId)
                .OrderByDescending(o => o.Date)
                .ToListAsync();

            return await MapOrdersWithDisputesAsync(orders);
        }

        private async Task<List<OrderResponseDto>> MapOrdersWithDisputesAsync(List<Order> orders)
        {
            var orderIds = orders.Select(o => o.Id).ToList();
            var activeDisputes = await _dbContext.Disputes
                .Where(d => orderIds.Contains(d.OrderId))
                .OrderByDescending(d => d.CreateAt)
                .ToListAsync();

            var dtos = orders.Select(OrderMapper.ToOrderResponseDto).ToList();
            foreach (var dto in dtos)
            {
                var dispute = activeDisputes.FirstOrDefault(d => d.OrderId == dto.Id);
                if (dispute != null)
                {
                    dto.DisputeId = dispute.Id;
                }
            }
            return dtos;
        }

        public async Task<OnHoldMoneyReponse> OnHoldMoneyReponse()
        {
            var buyeronholdmoney = await _dbContext.Orders.Where(c => c.IsRelease == false && c.Status != (int)OrderStatus.Refunded).SumAsync(s => s.Total);
            var sellerreleasemoney = await _dbContext.Orders.Where(c => c.IsRelease == true).SumAsync(s => s.Total);
            
            return new OnHoldMoneyReponse
            {
                BuyerHoldingMoney = buyeronholdmoney,
                SellerReleaseMoney = sellerreleasemoney
            };
        }
        public async Task<EbayClone.dto.common.PagedResult<DisbursementResponseDto>> GetDisbursementsAsync(int page, int pageSize)
        {
            var query = _dbContext.Orders
                .Include(o => o.Seller)
                .Where(o => o.IsRelease)
                .OrderByDescending(o => o.ReleasedDate);

            var totalItems = await query.CountAsync();
            var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);

            var items = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(o => new DisbursementResponseDto
                {
                    OrderId = o.Id,
                    SellerName = o.Seller.Name,
                    TotalAmount = o.Total,
                    CommissionFee = o.CommissionFee ?? 0.05m,
                    ReleasedAmount = o.Total - (o.Total * (o.CommissionFee ?? 0.05m)),
                    ReleasedDate = o.ReleasedDate
                })
                .ToListAsync();

            return new EbayClone.dto.common.PagedResult<DisbursementResponseDto>
            {
                Page = page,
                PageSize = pageSize,
                TotalItems = totalItems,
                TotalPages = totalPages,
                Items = items
            };
        }

        public async Task<UpdateShippedDateDto> UpdateShippedDateAsync(int orderId, string trackingNumber)
        {
            var order = await _dbContext.Orders.Where(o => o.Id == orderId && o.Status == (int)OrderStatus.GoodPreparation).FirstOrDefaultAsync();
            if(order == null)
            {
                throw new AppException(Constants.Fail.ORDER_NOT_FOUND_FOR_USER);
            }
            order.Status = (int)OrderStatus.Shipped;
            order.ActualShipDate = DateTime.Now;
            order.TrackingNumber = trackingNumber;
            await _dbContext.SaveChangesAsync();
            return new UpdateShippedDateDto
            {
                ActualShippedDate = order.ActualShipDate,
            };
        }
        public async Task<EbayClone.dto.common.PagedResult<OrderResponseDto>> GetOrdersForAdminAsync(OrderSearchDto dto, int page, int pageSize)
        {
            IQueryable<Order> query = _dbContext.Orders
                .Include(o => o.Seller)
                .Include(o => o.Buyer)
                .AsNoTracking();

            if (!string.IsNullOrEmpty(dto.Keyword))
            {
                var keyword = dto.Keyword.Trim().ToLower();
                query = query.Where(o =>
                    o.Id.ToString().Contains(keyword) ||
                    o.Buyer.Name.ToLower().Contains(keyword) ||
                    o.Seller.Name.ToLower().Contains(keyword)
                );
            }

            if (dto.status.HasValue)
            {
                query = query.Where(o => o.Status == dto.status.Value);
            }

            if (dto.minPrice.HasValue)
            {
                query = query.Where(o => o.Total >= dto.minPrice.Value);
            }

            if (dto.maxPrice.HasValue)
            {
                query = query.Where(o => o.Total <= dto.maxPrice.Value);
            }

            if (dto.fromDate.HasValue)
            {
                var from = dto.fromDate.Value.ToDateTime(TimeOnly.MinValue);
                query = query.Where(o => o.Date >= from);
            }

            if (dto.toDate.HasValue)
            {
                var to = dto.toDate.Value.ToDateTime(TimeOnly.MaxValue);
                query = query.Where(o => o.Date <= to);
            }

            var totalItems = await query.CountAsync();
            var totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);

            var items = await query
                .OrderByDescending(o => o.Date)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(o => OrderMapper.ToOrderResponseDto(o))
                .ToListAsync();

            return new EbayClone.dto.common.PagedResult<OrderResponseDto>
            {
                Page = page,
                PageSize = pageSize,
                TotalItems = totalItems,
                TotalPages = totalPages,
                Items = items
            };
        }
    }
}
