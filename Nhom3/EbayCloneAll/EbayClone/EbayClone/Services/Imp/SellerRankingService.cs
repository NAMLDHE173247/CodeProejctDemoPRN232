using EbayClone.Enums;
using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class SellerRankingService : ISellerRankingService
    {
        private readonly SQLServerDBContext _dbContext;

        public SellerRankingService(SQLServerDBContext dbContext)
        {
            _dbContext = dbContext;
        }

        public async Task UpdateSellerRankings()
        {
            var stores = await _dbContext.Stores.ToListAsync();
            var oneYearAgo = DateTime.Now.AddYears(-1);
            var ninetyDaysAgo = DateTime.Now.AddDays(-90);

            foreach (var store in stores)
            {
                // 1. Membership >= 90 days
                if (store.CreatedAt > ninetyDaysAgo)
                {
                    store.IsTopRated = false;
                    continue;
                }

                var sellerOrders = await _dbContext.Orders
                    .Where(o => o.SellerId == store.UserId && o.Date >= oneYearAgo)
                    .ToListAsync();

                int totalOrders = sellerOrders.Count;
                if (totalOrders == 0)
                {
                    store.IsTopRated = false;
                    continue;
                }

                // 2. Sold at least 100 products (Assuming total orders as proxy for sold products if 1 order = 1 product mostly, 
                // or I should sum quantities. Let's stick to order count or quantity if possible)
                // The user said "bán được ít nhất 100 sản phẩm". Let's check OrderItems.
                var orderIds = sellerOrders.Select(o => o.Id).ToList();
                var totalProductQuantity = await _dbContext.OrderItems
                    .Where(oi => orderIds.Contains(oi.OrderId))
                    .SumAsync(oi => oi.Quantity);

                if (totalProductQuantity < 100)
                {
                    store.IsTopRated = false;
                    continue;
                }

                // 3. Revenue > 25,000,000 in last 12 months (status = released)
                // Revenue = total order - commission fee * total order
                decimal totalRevenue = sellerOrders
                    .Where(o => o.IsRelease == true)
                    .Sum(o => o.Total - (o.CommissionFee ?? 0.05m) * o.Total);

                if (totalRevenue <= 25000000)
                {
                    store.IsTopRated = false;
                    continue;
                }

                // 4. Transaction defect rate < 0.3%
                // (CanceledBySeller, status Disputed và IsAdminIntervened == 1) / totalOrders
                int defectOrders = sellerOrders.Count(o => 
                    o.Status == (int)OrderStatus.CanceledBySeller || 
                    (o.Status == (int)OrderStatus.Disputed && o.IsAdminIntervened));

                double defectRate = (double)defectOrders / totalOrders;
                if (defectRate >= 0.005)
                {
                    store.IsTopRated = false;
                    continue;
                }

                // 5. Late shipment rate < 3%
                // (ActualShipDate > EstimatedShipDate) / totalOrders
                int lateOrders = sellerOrders.Count(o => o.ActualShipDate > o.EstimatedShipDate);
                double lateRate = (double)lateOrders / totalOrders;
                if (lateRate >= 0.03)
                {
                    store.IsTopRated = false;
                    continue;
                }

                // 6. Unresolved cases rate < 0.3%
                // Interpreting this as orders where admin had to intervene in a dispute
                int unresolvedOrders = sellerOrders.Count(o => o.Status == (int)OrderStatus.Disputed && o.IsAdminIntervened);
                double unresolvedRate = (double)unresolvedOrders / totalOrders;
                if (unresolvedRate >= 0.003)
                {
                    store.IsTopRated = false;
                    continue;
                }

                store.IsTopRated = true;

                // Above Standard Criteria
                // 1. Activity > 90 days (Already checked above)
                
                // 2. Defect Rate (last 12 months)
                // < 2% (if > 400 orders in 3 months) or < 3 defect orders (if < 400 orders in 3 months)
                var threeMonthsAgo = DateTime.Now.AddMonths(-3);
                int recentOrdersCount = await _dbContext.Orders.CountAsync(o => o.SellerId == store.UserId && o.Date >= threeMonthsAgo);
                
                bool isDefectOk = recentOrdersCount > 400 ? defectRate < 0.02 : defectOrders < 3;

                // 3. Late Shipment Rate < 10%
                bool isLateOk = lateRate < 0.10;

                // 4. Unresolved Cases Rate < 0.3% or <= 2 cases
                bool isUnresolvedOk = unresolvedRate < 0.003 || unresolvedOrders <= 2;

                store.IsAboveStandard = isDefectOk && isLateOk && isUnresolvedOk;
            }

            await _dbContext.SaveChangesAsync();
        }
    }
}
