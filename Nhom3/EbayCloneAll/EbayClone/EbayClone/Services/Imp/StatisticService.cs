using EbayClone.Model;
using EbayClone.Services.Interface;
using EbayClone.Ulties;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Services.Imp
{
    public class StatisticService : IStatisticService
    {
        private readonly SQLServerDBContext _dbContext;
        private const string monthPeriod = "month";
        private const string weekPeriod = "week";
        private const string yearPeriod = "year";
        public StatisticService(SQLServerDBContext dBContext)
        {
            _dbContext = dBContext;
        }
        public async Task<List<decimal>> GetGMV(DateOnly start, string period)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, period);
            foreach (var range in periods)
            {
                var sum = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .SumAsync(o => (decimal?)o.Total) ?? 0m;
                results.Add(sum);
            }
            return results;
        }

        public async Task<List<decimal>> GetRepeatPurchaseRate(DateOnly start, string period)
        {
            List<decimal> results = new List<decimal>();
            var periods = GetPeriodRanges(start, monthPeriod); // Mặc định tính theo tháng
            foreach (var range in periods)
            {
                decimal rate = await GetRepeatPurchaseRateOfMonth(range.Start.Month, range.Start.Year);
                results.Add(rate);
            }
            return results;
        }
        private async Task<List<int>> GetListUserIdAtMonth(int month,int year)
        {
            return await _dbContext.Orders
                .Where(x => x.Date.Month == month && x.Date.Year == year)
                .Select(x => x.BuyerId).Distinct().ToListAsync();
        }
        private async Task<decimal> GetRepeatPurchaseRateOfMonth(int month,int year)
        {
            int previousMonth;
            int previousYear;
            if(month == 1)
            {
                previousMonth = 12;
                previousYear = year - 1;
            }
            else
            {
                previousMonth = month- 1;
                previousYear = year;
            }
            List<int> usersAtMonth = await GetListUserIdAtMonth(month,year);
            List<int> usersAtPreMonth = await GetListUserIdAtMonth(previousMonth, previousYear);
            if(usersAtMonth.Count == 0 || usersAtPreMonth.Count == 0) return 0;
            int repeat = usersAtPreMonth.Intersect(usersAtMonth).Count();
            return (decimal)repeat / usersAtMonth.Count;
        }
        public async Task<List<decimal>> GetTakeRate(DateOnly start, string period)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, period);
            foreach (var range in periods)
            {
                var sum = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .SumAsync(o => (decimal?)(o.Total * (o.CommissionFee ?? 0))) ?? 0m;
                results.Add(sum);
            }
            return results;
        }

        public async Task<List<decimal>> GetActiveBuyersVsSellers(DateOnly start, string period)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, period);
            foreach (var range in periods)
            {
                int buyers = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .Select(o => o.BuyerId).Distinct().CountAsync();
                int sellers = await _dbContext.Stores
                    .Where(s => s.CreatedAt <= range.End)
                    .CountAsync();
                results.Add(sellers == 0 ? buyers : (decimal)buyers / sellers);
            }
            return results;
        }

        public async Task<List<decimal>> GetSellerRetentionRate(DateOnly start)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, monthPeriod);
            foreach (var range in periods)
            {
                var activeSellers = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .Select(o => o.SellerId).Distinct().CountAsync();
                var totalSellers = await _dbContext.Stores
                    .Where(s => s.CreatedAt <= range.End)
                    .CountAsync();
                results.Add(totalSellers == 0 ? 0 : (decimal)activeSellers / totalSellers);
            }
            return results;
        }

        public async Task<List<decimal>> GetAverageItemsPerSeller(DateOnly start, string period)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, period);
            foreach (var range in periods)
            {
                var totalProducts = await _dbContext.Products
                    .Where(p => p.CreatedAt <= range.End)
                    .CountAsync();
                var totalSellers = await _dbContext.Stores
                    .Where(s => s.CreatedAt <= range.End)
                    .CountAsync();
                results.Add(totalSellers == 0 ? totalProducts : (decimal)totalProducts / totalSellers);
            }
            return results;
        }

        public async Task<List<decimal>> GetODR(DateOnly start, string period)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, period);
            foreach (var range in periods)
            {
                var totalOrders = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .CountAsync();
                if (totalOrders == 0)
                {
                    results.Add(0);
                    continue;
                }

                // ODR = (Disputes + Cancelled (Status 4?) + Late) / Total
                // Giao chậm (late) có thể tính từ ShippingInfor nếu ArrivalDate > EstimatedArrival
                var failedOrders = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .Where(o => o.Status >= 4 || _dbContext.Disputes.Any(d => d.OrderId == o.Id))
                    .CountAsync();

                results.Add((decimal)failedOrders / totalOrders);
            }
            return results;
        }

        public async Task<List<decimal>> GetDisputeRate(DateOnly start, string period)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, period);
            foreach (var range in periods)
            {
                var totalOrders = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .CountAsync();
                if (totalOrders == 0)
                {
                    results.Add(0);
                    continue;
                }
                var disputes = await _dbContext.Disputes
                    .Where(d => d.CreateAt >= range.Start && d.CreateAt <= range.End)
                    .CountAsync();
                results.Add((decimal)disputes / totalOrders);
            }
            return results;
        }

        public async Task<List<decimal>> GetAOV(DateOnly start, string period)
        {
            var results = new List<decimal>();
            var periods = GetPeriodRanges(start, period);
            foreach (var range in periods)
            {
                var stats = await _dbContext.Orders
                    .Where(o => o.Date >= range.Start && o.Date <= range.End)
                    .GroupBy(o => 1)
                    .Select(g => new { Sum = g.Sum(o => o.Total), Count = g.Count() })
                    .FirstOrDefaultAsync();
                results.Add(stats == null || stats.Count == 0 ? 0 : stats.Sum / stats.Count);
            }
            return results;
        }

        private List<(DateTime Start, DateTime End)> GetPeriodRanges(DateOnly start, string period)
        {
            var ranges = new List<(DateTime Start, DateTime End)>();
            DateTime current = start.ToDateTime(TimeOnly.MinValue);
            DateTime now = DateTime.Now;

            if (period == weekPeriod)
            {
                current = Ulti<object>.GetFirstDayOfWeek(start);
                while (current <= now)
                {
                    ranges.Add((current, current.AddDays(7).AddTicks(-1)));
                    current = current.AddDays(7);
                }
            }
            else if (period == monthPeriod)
            {
                current = new DateTime(current.Year, current.Month, 1);
                while (current <= now)
                {
                    ranges.Add((current, current.AddMonths(1).AddTicks(-1)));
                    current = current.AddMonths(1);
                }
            }
            else // year
            {
                current = new DateTime(current.Year, 1, 1);
                while (current <= now)
                {
                    ranges.Add((current, current.AddYears(1).AddTicks(-1)));
                    current = current.AddYears(1);
                }
            }
            return ranges;
        }
    }
}
