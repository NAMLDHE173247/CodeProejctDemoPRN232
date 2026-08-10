using EbayClone.dto.Analystic;
using EbayClone.Constants;
using EbayClone.Model;
using EbayClone.Enums;
using EbayClone.Enum;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Globalization;

public class AnalysticsService : IAnalysticsService
{
    private readonly SQLServerDBContext _context;

    public AnalysticsService(SQLServerDBContext context)
    {
        _context = context;
    }

    // ================= ORDER =================
    public async Task<ChartResponseDto> GetOrderMetrics(DateTime? from, DateTime? to)
    {
        var query = _context.Orders.AsQueryable();

        if (from.HasValue)
            query = query.Where(x => x.CreateAt >= from);

        if (to.HasValue)
            query = query.Where(x => x.CreateAt <= to);

        var rawData = await query
            .GroupBy(x => new { x.CreateAt.Year, x.CreateAt.Month })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                Count = g.Count()
            })
            .OrderBy(x => x.Year)
            .ThenBy(x => x.Month)
            .ToListAsync(); // 🔥 execute SQL here

        // 👉 xử lý string ở RAM (C#)
        var labels = rawData
            .Select(x => $"{x.Month}/{x.Year}")
            .ToList();

        var data = rawData
            .Select(x => (double)x.Count)
            .ToList();

        return new ChartResponseDto
        {
            Labels = labels,
            Datasets = new List<DatasetDto>
        {
            new DatasetDto
            {
                Label = "Orders",
                Data = data
            }
        }
        };
    }

    // ================= CONVERSION =================
    public async Task<ConversionDto> GetConversionMetrics(DateTime? from, DateTime? to)
    {
        var audit = _context.AuditLogs.AsQueryable();

        if (from.HasValue)
            audit = audit.Where(x => x.CreatedAt >= from);

        if (to.HasValue)
            audit = audit.Where(x => x.CreatedAt <= to);

        var grouped = await audit
            .GroupBy(x => x.Action)
            .Select(g => new { action = g.Key, count = g.Count() })
            .ToListAsync();

        int Get(string action) => grouped.FirstOrDefault(x => x.action == action)?.count ?? 0;

        var view = Get("VIEW_PRODUCT");
        var cart = Get("ADD_TO_CART");
        var checkout = Get("CHECKOUT");
        var payment = Get("PAYMENT_SUCCESS");

        return new ConversionDto
        {
            View = view,
            AddToCart = cart,
            Checkout = checkout,
            Payment = payment,
            ConversionRate = checkout == 0 ? 0 : (double)payment / checkout * 100
        };
    }

    // ================= REVENUE =================
    public async Task<RevenueDto> GetRevenueMetrics(DateTime? from, DateTime? to)
    {
        var query = _context.Orders.AsQueryable();

        if (from.HasValue)
            query = query.Where(x => x.CreateAt >= from);

        if (to.HasValue)
            query = query.Where(x => x.CreateAt <= to);

        var total = await query.SumAsync(x => (double?)x.Total) ?? 0;

        var raw = await query
            .GroupBy(x => x.SellerId)
            .Select(g => new
            {
                SellerId = g.Key,
                Value = g.Sum(x => x.Total)
            })
            .ToListAsync(); // 🔥 execute SQL first

        return new RevenueDto
        {
            TotalRevenue = total,
            Labels = raw.Select(x => $"Seller {x.SellerId}").ToList(), // ✅ xử lý ở C#
            Data = raw.Select(x => (double)x.Value).ToList()
        };
    }

    // ================= REVENUE (BY DAY) =================
    public async Task<RevenueAnalyticsResponseDto> GetRevenueAnalytics(DateTime startDate, DateTime endDate)
    {
        var start = startDate.Date;
        var end = endDate.Date;
        if (start > end)
            throw new ArgumentException("startDate must be <= endDate");

        // Use CreateAt as "createdAt" in analytics requirement.
        // GMV excludes the "cancel" statuses (CanceledByBuyer/Seller/Admin).
        int completedStatus = (int)OrderStatus.Completed;
        int refundedStatus = (int)OrderStatus.Refunded;
        int canceledByBuyerStatus = (int)OrderStatus.CanceledByBuyer;
        int canceledBySellerStatus = (int)OrderStatus.CanceledBySeller;
        int canceledByAdminStatus = (int)OrderStatus.CanceledByAdmin;

        var from = start;
        var toExclusive = end.AddDays(1);

        var grouped = await _context.Orders
            .Where(o => o.CreateAt >= from && o.CreateAt < toExclusive)
            .GroupBy(o => o.CreateAt.Date)
            .Select(g => new
            {
                Date = g.Key,
                Revenue = g.Sum(o => o.Status == completedStatus ? o.Total : 0m),
                Gmv = g.Sum(o =>
                    o.Status != canceledByBuyerStatus &&
                    o.Status != canceledBySellerStatus &&
                    o.Status != canceledByAdminStatus
                        ? o.Total
                        : 0m),
                Refund = g.Sum(o => o.Status == refundedStatus ? o.Total : 0m),
                Cancel = g.Sum(o =>
                    (o.Status == canceledByBuyerStatus ||
                     o.Status == canceledBySellerStatus ||
                     o.Status == canceledByAdminStatus)
                        ? o.Total
                        : 0m)
            })
            .ToListAsync();

        var byDate = new Dictionary<DateTime, (decimal revenue, decimal gmv, decimal refund, decimal cancel)>();
        foreach (var row in grouped)
        {
            byDate[row.Date] = (row.Revenue, row.Gmv, row.Refund, row.Cancel);
        }

        var labels = new List<string>();
        var revenueData = new List<double>();
        var gmvData = new List<double>();
        var refundData = new List<double>();
        var cancelData = new List<double>();

        for (var d = start; d <= end; d = d.AddDays(1))
        {
            labels.Add(d.ToString("MM/dd", CultureInfo.InvariantCulture));

            if (byDate.TryGetValue(d, out var row))
            {
                revenueData.Add((double)row.revenue);
                gmvData.Add((double)row.gmv);
                refundData.Add((double)row.refund);
                cancelData.Add((double)row.cancel);
            }
            else
            {
                revenueData.Add(0);
                gmvData.Add(0);
                refundData.Add(0);
                cancelData.Add(0);
            }
        }

        return new RevenueAnalyticsResponseDto
        {
            Labels = labels,
            Datasets = new List<RevenueAnalyticsDatasetDto>
            {
                new RevenueAnalyticsDatasetDto
                {
                    Id = "revenue",
                    Label = "Revenue ($)",
                    Data = revenueData
                },
                new RevenueAnalyticsDatasetDto
                {
                    Id = "gmv",
                    Label = "GMV (Gross Merchandise Value)",
                    Data = gmvData
                },
                new RevenueAnalyticsDatasetDto
                {
                    Id = "refund",
                    Label = "Refund ($)",
                    Data = refundData
                },
                new RevenueAnalyticsDatasetDto
                {
                    Id = "cancel",
                    Label = "Cancel ($)",
                    Data = cancelData
                }
            }
        };
    }

    // ================= USER ACTIONS (BY DAY) =================
    public async Task<UserActionsAnalyticsResponseDto> GetUserActionsAnalytics(DateTime startDate, DateTime endDate)
    {
        var start = startDate.Date;
        var end = endDate.Date;
        if (start > end)
            throw new ArgumentException("startDate must be <= endDate");

        var from = start;
        var toExclusive = end.AddDays(1);

        // Data source assumption:
        // - "ActivityLogs (or Events)" in requirement is mapped to TrackingLogs in this project.
        // - Some events may be stored as either CamelCase or UPPER_SNAKE_CASE, so we match both.
        var grouped = await _context.TrackingLogs
            .Where(t => t.CreatedAt >= from && t.CreatedAt < toExclusive)
            .GroupBy(t => t.CreatedAt.Date)
            .Select(g => new
            {
                Date = g.Key,
                Login = g.Count(x => x.EventType == "Login" || x.EventType == "LOGIN"),
                Register = g.Count(x => x.EventType == "Register" || x.EventType == "REGISTER"),
                ViewProduct = g.Count(x => x.EventType == "ViewProduct" || x.EventType == "VIEW_PRODUCT" || x.EventType == "VIEWPRODUCT"),
                AddToCart = g.Count(x => x.EventType == "AddToCart" || x.EventType == "ADD_TO_CART" || x.EventType == "ADDTOCART"),
                Purchase = g.Count(x => x.EventType == "Purchase" || x.EventType == "PURCHASE"),
                CancelOrder = g.Count(x => x.EventType == "CancelOrder" || x.EventType == "CANCEL_ORDER")
            })
            .ToListAsync();

        var byDate = new Dictionary<DateTime, (int login, int register, int viewProduct, int addToCart, int purchase, int cancelOrder)>();
        foreach (var row in grouped)
        {
            byDate[row.Date] = (row.Login, row.Register, row.ViewProduct, row.AddToCart, row.Purchase, row.CancelOrder);
        }

        var labels = new List<string>();
        var loginData = new List<double>();
        var registerData = new List<double>();
        var viewProductData = new List<double>();
        var addToCartData = new List<double>();
        var purchaseData = new List<double>();
        var cancelOrderData = new List<double>();

        for (var d = start; d <= end; d = d.AddDays(1))
        {
            labels.Add(d.ToString("MM/dd", CultureInfo.InvariantCulture));

            if (byDate.TryGetValue(d, out var row))
            {
                loginData.Add(row.login);
                registerData.Add(row.register);
                viewProductData.Add(row.viewProduct);
                addToCartData.Add(row.addToCart);
                purchaseData.Add(row.purchase);
                cancelOrderData.Add(row.cancelOrder);
            }
            else
            {
                loginData.Add(0);
                registerData.Add(0);
                viewProductData.Add(0);
                addToCartData.Add(0);
                purchaseData.Add(0);
                cancelOrderData.Add(0);
            }
        }

        return new UserActionsAnalyticsResponseDto
        {
            Labels = labels,
            Datasets = new List<UserActionsAnalyticsDatasetDto>
            {
                new UserActionsAnalyticsDatasetDto { Id = "login", Label = "Login", Data = loginData },
                new UserActionsAnalyticsDatasetDto { Id = "register", Label = "Register", Data = registerData },
                new UserActionsAnalyticsDatasetDto { Id = "viewProduct", Label = "View Product", Data = viewProductData },
                new UserActionsAnalyticsDatasetDto { Id = "addToCart", Label = "Add to Cart", Data = addToCartData },
                new UserActionsAnalyticsDatasetDto { Id = "purchase", Label = "Purchase", Data = purchaseData },
                new UserActionsAnalyticsDatasetDto { Id = "cancelOrder", Label = "Cancel Order", Data = cancelOrderData }
            }
        };
    }

    // ================= USER DISTRIBUTION (BY ROLE + STATUS) =================
    public async Task<UserDistributionAnalyticsResponseDto> GetUserDistributionAnalytics()
    {
        // Top-level roles
        const string buyerRole = "Buyer";
        const string sellerRole = "Seller";
        const string adminRole = "Admin";

        var grouped = await _context.Users
            .GroupBy(u => new { u.Role, u.Status })
            .Select(g => new
            {
                Role = g.Key.Role,
                Status = g.Key.Status,
                Count = g.Count()
            })
            .ToListAsync();

        var counts = new Dictionary<(string role, int status), int>();
        foreach (var row in grouped)
        {
            counts[(row.Role, row.Status)] = row.Count;
        }

        int GetCount(string role, int status)
            => counts.TryGetValue((role, status), out var c) ? c : 0;

        int buyerTotal = GetCount(buyerRole, UserStatus.Active) +
                          GetCount(buyerRole, UserStatus.Restricted) +
                          GetCount(buyerRole, UserStatus.Suspended) +
                          GetCount(buyerRole, UserStatus.Banned) +
                          GetCount(buyerRole, UserStatus.PendingApproval) +
                          GetCount(buyerRole, UserStatus.Approved) +
                          GetCount(buyerRole, UserStatus.Rejected);

        int sellerTotal = GetCount(sellerRole, UserStatus.Active) +
                          GetCount(sellerRole, UserStatus.Restricted) +
                          GetCount(sellerRole, UserStatus.Suspended) +
                          GetCount(sellerRole, UserStatus.Banned) +
                          GetCount(sellerRole, UserStatus.PendingApproval) +
                          GetCount(sellerRole, UserStatus.Approved) +
                          GetCount(sellerRole, UserStatus.Rejected) +
                          GetCount(sellerRole, UserStatus.NeedMoreInfo);

        int adminTotal = GetCount(adminRole, UserStatus.Active) +
                          GetCount(adminRole, UserStatus.Restricted) +
                          GetCount(adminRole, UserStatus.Suspended) +
                          GetCount(adminRole, UserStatus.Banned) +
                          GetCount(adminRole, UserStatus.PendingApproval) +
                          GetCount(adminRole, UserStatus.Approved) +
                          GetCount(adminRole, UserStatus.Rejected);

        var response = new UserDistributionAnalyticsResponseDto
        {
            Labels = new List<string> { "Buyers", "Sellers", "Admins" },
            Datasets = new List<UserDistributionDatasetDto>
            {
                new UserDistributionDatasetDto
                {
                    Label = "Users",
                    Data = new List<int> { buyerTotal, sellerTotal, adminTotal }
                }
            },
            SubDistributions = new Dictionary<string, UserStatusSubDistributionDto>
            {
                ["Buyers"] = new UserStatusSubDistributionDto
                {
                    Labels = new List<string>
                    {
                        "Active",
                        "Restricted",
                        "Suspended",
                        "Banned",
                        "PendingApproval",
                        "Approved",
                        "Rejected"
                    },
                    Data = new List<int>
                    {
                        GetCount(buyerRole, UserStatus.Active),
                        GetCount(buyerRole, UserStatus.Restricted),
                        GetCount(buyerRole, UserStatus.Suspended),
                        GetCount(buyerRole, UserStatus.Banned),
                        GetCount(buyerRole, UserStatus.PendingApproval),
                        GetCount(buyerRole, UserStatus.Approved),
                        GetCount(buyerRole, UserStatus.Rejected)
                    }
                },
                ["Sellers"] = new UserStatusSubDistributionDto
                {
                    Labels = new List<string>
                    {
                        "Active",
                        "Restricted",
                        "Suspended",
                        "Banned",
                        "PendingApproval",
                        "Approved",
                        "Rejected",
                        "NeedMoreInfo"
                    },
                    Data = new List<int>
                    {
                        GetCount(sellerRole, UserStatus.Active),
                        GetCount(sellerRole, UserStatus.Restricted),
                        GetCount(sellerRole, UserStatus.Suspended),
                        GetCount(sellerRole, UserStatus.Banned),
                        GetCount(sellerRole, UserStatus.PendingApproval),
                        GetCount(sellerRole, UserStatus.Approved),
                        GetCount(sellerRole, UserStatus.Rejected),
                        GetCount(sellerRole, UserStatus.NeedMoreInfo)
                    }
                }
            }
        };

        return response;
    }

    // ================= REPORTS (BY REASON + DAY) =================
    public async Task<ReportsAnalyticsResponseDto> GetReportsAnalytics(DateTime startDate, DateTime endDate)
    {
        var start = startDate.Date;
        var end = endDate.Date;
        if (start > end)
            throw new ArgumentException("startDate must be <= endDate");

        var from = start;
        var toExclusive = end.AddDays(1);

        var grouped = await _context.ProductReports
            .Where(r => r.CreatedAt >= from && r.CreatedAt < toExclusive)
            .GroupBy(r => new { Day = r.CreatedAt.Date, r.Reason })
            .Select(g => new
            {
                g.Key.Day,
                Reason = g.Key.Reason,
                Count = g.Count()
            })
            .ToListAsync();

        var byDayReason = new Dictionary<(DateTime day, ReportReason reason), int>();
        foreach (var row in grouped)
        {
            byDayReason[(row.Day, row.Reason)] = row.Count;
        }

        // Fixed output order + mapping enum -> (id,label)
        var reasonSeries = new (ReportReason Reason, string Id, string Label)[]
        {
            (ReportReason.InappropriateContent, "InappropriateContent", "Inappropriate Content"),
            (ReportReason.ProhibitedItem, "ProhibitedItem", "Prohibited Item"),
            (ReportReason.IntellectualPropertyViolation, "IntellectualProperty", "IP Violation"),
            (ReportReason.FraudOrScam, "FraudOrScam", "Fraud or Scam"),
            (ReportReason.FakeProduct, "FakeProduct", "Fake Product"),
            (ReportReason.MisleadingInformation, "MisleadingInfo", "Misleading Info"),
            (ReportReason.WrongCategory, "WrongCategory", "Wrong Category"),
            (ReportReason.DuplicateListing, "DuplicateListing", "Duplicate Listing"),
            (ReportReason.PriceManipulation, "PriceManipulation", "Price Manipulation"),
            (ReportReason.SellerViolation, "SellerViolation", "Seller Violation"),
            (ReportReason.Other, "Other", "Other"),
        };

        var labels = new List<string>();
        var dataById = new Dictionary<string, List<double>>();
        foreach (var series in reasonSeries)
        {
            dataById[series.Id] = new List<double>();
        }

        for (var d = start; d <= end; d = d.AddDays(1))
        {
            labels.Add(d.ToString("MM/dd", CultureInfo.InvariantCulture));

            foreach (var series in reasonSeries)
            {
                var c = byDayReason.TryGetValue((d, series.Reason), out var v) ? v : 0;
                dataById[series.Id].Add(c);
            }
        }

        var datasets = new List<ReportsAnalyticsDatasetDto>();
        foreach (var series in reasonSeries)
        {
            datasets.Add(new ReportsAnalyticsDatasetDto
            {
                Id = series.Id,
                Label = series.Label,
                Data = dataById[series.Id]
            });
        }

        return new ReportsAnalyticsResponseDto
        {
            Labels = labels,
            Datasets = datasets
        };
    }

    // ================= ORDER RATE (BY STATUS + MONTH) =================
    public async Task<OrderRateAnalyticsResponseDto> GetOrderRateAnalytics(DateTime? startDate, DateTime? endDate)
    {
        // Default: last 12 months including current month (UTC)
        var nowUtc = DateTime.UtcNow;
        var defaultEndMonth = new DateTime(nowUtc.Year, nowUtc.Month, 1);
        var defaultStartMonth = defaultEndMonth.AddMonths(-11);

        var startMonth = startDate.HasValue
            ? new DateTime(startDate.Value.Year, startDate.Value.Month, 1)
            : defaultStartMonth;

        var endMonth = endDate.HasValue
            ? new DateTime(endDate.Value.Year, endDate.Value.Month, 1)
            : defaultEndMonth;

        if (startMonth > endMonth)
            throw new ArgumentException("startDate must be <= endDate");

        var from = startMonth;
        var toExclusive = endMonth.AddMonths(1);

        var grouped = await _context.Orders
            .Where(o => o.CreateAt >= from && o.CreateAt < toExclusive)
            .GroupBy(o => new { o.CreateAt.Year, o.CreateAt.Month, o.Status })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                Status = g.Key.Status,
                Count = g.Count()
            })
            .ToListAsync();

        var byMonthStatus = new Dictionary<(int year, int month, int status), int>();
        foreach (var row in grouped)
        {
            byMonthStatus[(row.Year, row.Month, row.Status)] = row.Count;
        }

        var statuses = new (OrderStatus Status, string Id, string Label)[]
        {
            (OrderStatus.PendingPayment, "PendingPayment", "Pending Payment"),
            (OrderStatus.AwaitingConfirm, "AwaitingConfirm", "Awaiting Confirm"),
            (OrderStatus.GoodPreparation, "GoodPreparation", "Good Preparation"),
            (OrderStatus.Shipped, "Shipped", "Shipped"),
            (OrderStatus.Deliveried, "Deliveried", "Deliveried"),
            (OrderStatus.Completed, "Completed", "Completed"),
            (OrderStatus.Refunded, "Refunded", "Refunded"),
            (OrderStatus.CanceledByBuyer, "CanceledByBuyer", "Canceled By Buyer"),
            (OrderStatus.CanceledBySeller, "CanceledBySeller", "Canceled By Seller"),
            (OrderStatus.CanceledByAdmin, "CanceledByAdmin", "Canceled By Admin"),
            (OrderStatus.ReturnRequested, "ReturnRequested", "Return Requested"),
            (OrderStatus.ReturnRejected, "ReturnRejected", "Return Rejected"),
            (OrderStatus.Returning, "Returning", "Returning"),
            (OrderStatus.Returned, "Returned", "Returned"),
            (OrderStatus.Disputed, "Disputed", "Disputed"),
        };

        var labels = new List<string>();
        var dataById = new Dictionary<string, List<double>>();
        foreach (var s in statuses)
            dataById[s.Id] = new List<double>();

        for (var cur = startMonth; cur <= endMonth; cur = cur.AddMonths(1))
        {
            labels.Add(cur.ToString("MMM yy", CultureInfo.InvariantCulture));

            foreach (var s in statuses)
            {
                var key = (cur.Year, cur.Month, (int)s.Status);
                var c = byMonthStatus.TryGetValue(key, out var v) ? v : 0;
                dataById[s.Id].Add(c);
            }
        }

        var datasets = new List<OrderRateAnalyticsDatasetDto>();
        foreach (var s in statuses)
        {
            datasets.Add(new OrderRateAnalyticsDatasetDto
            {
                Id = s.Id,
                Label = s.Label,
                Data = dataById[s.Id]
            });
        }

        return new OrderRateAnalyticsResponseDto
        {
            Labels = labels,
            Datasets = datasets
        };
    }

    // ================= REGISTRATIONS (BY DAY) =================
    public async Task<ChartResponseDto> GetRegistrationsAnalytics(DateTime startDate, DateTime endDate)
    {
        var start = startDate.Date;
        var end = endDate.Date;
        if (start > end)
            throw new ArgumentException("startDate must be <= endDate");

        var from = start;
        var toExclusive = end.AddDays(1);

        var grouped = await _context.Users
            .Where(u => u.CreatedAt >= from && u.CreatedAt < toExclusive)
            .GroupBy(u => u.CreatedAt.Date)
            .Select(g => new
            {
                Day = g.Key,
                Count = g.Count()
            })
            .ToListAsync();

        var byDay = new Dictionary<DateTime, int>();
        foreach (var row in grouped)
            byDay[row.Day] = row.Count;

        var labels = new List<string>();
        var data = new List<double>();

        for (var d = start; d <= end; d = d.AddDays(1))
        {
            labels.Add(d.ToString("MM/dd", CultureInfo.InvariantCulture));
            data.Add(byDay.TryGetValue(d, out var c) ? c : 0);
        }

        return new ChartResponseDto
        {
            Labels = labels,
            Datasets = new List<DatasetDto>
            {
                new DatasetDto
                {
                    Label = "New Users",
                    Data = data
                }
            }
        };
    }

    // ================= FUNNEL =================
    public async Task<FunnelDto> GetFunnelMetrics(DateTime? from, DateTime? to)
    {
        var audit = _context.AuditLogs.AsQueryable();

        if (from.HasValue)
            audit = audit.Where(x => x.CreatedAt >= from);

        if (to.HasValue)
            audit = audit.Where(x => x.CreatedAt <= to);

        var grouped = await audit
            .GroupBy(x => x.Action)
            .Select(g => new { action = g.Key, count = g.Count() })
            .ToListAsync();

        int Get(string action) => grouped.FirstOrDefault(x => x.action == action)?.count ?? 0;

        return new FunnelDto
        {
            Labels = new List<string> { "View", "Cart", "Checkout", "Payment" },
            Data = new List<int>
        {
            Get("VIEW_PRODUCT"),
            Get("ADD_TO_CART"),
            Get("CHECKOUT"),
            Get("PAYMENT_SUCCESS")
        }
        };
    }
}
