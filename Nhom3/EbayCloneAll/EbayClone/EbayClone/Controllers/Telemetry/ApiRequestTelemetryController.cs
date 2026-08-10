using EbayClone.dto;
using EbayClone.dto.ApiRequestTelemetry;
using EbayClone.Filters;
using EbayClone.Model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EbayClone.Controllers.Telemetry
{
    [Route("api/request-telemetry")]
    [ApiController]
    //[InternalIpFilter]
    //[Authorize(Roles = "Admin")]
    public class ApiRequestTelemetryController : ControllerBase
    {
        private readonly SQLServerDBContext _dbContext;

        public ApiRequestTelemetryController(SQLServerDBContext dbContext)
        {
            _dbContext = dbContext;
        }

        [HttpGet("daily-stats")]
        public async Task<ActionResult<ApiResponse<ApiRequestDailyStatsResponse>>> GetDailyStats(
            [FromQuery] DateOnly dateFrom,
            [FromQuery] DateOnly dateTo,
            [FromQuery] string? endpoint = null,
            [FromQuery] string? routeTemplate = null,
            [FromQuery] string? method = null)
        {
            if (dateTo < dateFrom)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "FAIL",
                    Code = 400,
                    Data = new
                    {
                        message = "`dateTo` phải lớn hơn hoặc bằng `dateFrom`."
                    }
                });
            }

            var startUtc = dateFrom.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            var endExclusiveUtc = dateTo.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            var normalizedEndpoint = NormalizeEndpoint(endpoint);
            var normalizedRouteTemplate = string.IsNullOrWhiteSpace(routeTemplate)
                ? null
                : NormalizeRouteTemplate(routeTemplate);
            var normalizedMethod = string.IsNullOrWhiteSpace(method)
                ? null
                : method.Trim().ToUpperInvariant();

            var query = _dbContext.ApiEndpointMinuteStats
                .AsNoTracking()
                .Where(x => x.BucketStartUtc >= startUtc && x.BucketStartUtc < endExclusiveUtc);

            if (!string.IsNullOrEmpty(normalizedEndpoint))
            {
                var endpointPrefix = $"api/{normalizedEndpoint}";
                query = query.Where(x =>
                    x.RouteTemplate == endpointPrefix ||
                    x.RouteTemplate.StartsWith(endpointPrefix + "/"));
            }

            if (!string.IsNullOrEmpty(normalizedRouteTemplate))
            {
                query = query.Where(x => x.RouteTemplate == normalizedRouteTemplate);
            }

            if (!string.IsNullOrEmpty(normalizedMethod))
            {
                query = query.Where(x => x.Method == normalizedMethod);
            }

            var aggregatedRows = await query
                .GroupBy(x => x.BucketStartUtc.Date)
                .Select(group => new
                {
                    Date = group.Key,
                    TotalRequests = group.Sum(x => x.RequestCount),
                    SlowRequests = group.Sum(x => x.SlowCount),
                    ClientErrorRequests = group.Sum(x => x.ClientErrorCount),
                    ServerErrorRequests = group.Sum(x => x.ServerErrorCount)
                })
                .ToListAsync();

            var rowMap = aggregatedRows.ToDictionary(
                x => DateOnly.FromDateTime(DateTime.SpecifyKind(x.Date, DateTimeKind.Utc)),
                x => x);

            var items = new List<ApiRequestDailyStatsPointResponse>();
            for (var date = dateFrom; date <= dateTo; date = date.AddDays(1))
            {
                if (rowMap.TryGetValue(date, out var row))
                {
                    items.Add(new ApiRequestDailyStatsPointResponse
                    {
                        Date = date,
                        TotalRequests = row.TotalRequests,
                        SlowRequests = row.SlowRequests,
                        ClientErrorRequests = row.ClientErrorRequests,
                        ServerErrorRequests = row.ServerErrorRequests,
                        ErrorRequests = row.ClientErrorRequests + row.ServerErrorRequests
                    });
                    continue;
                }

                items.Add(new ApiRequestDailyStatsPointResponse
                {
                    Date = date,
                    TotalRequests = 0,
                    SlowRequests = 0,
                    ClientErrorRequests = 0,
                    ServerErrorRequests = 0,
                    ErrorRequests = 0
                });
            }

            return Ok(new ApiResponse<ApiRequestDailyStatsResponse>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = new ApiRequestDailyStatsResponse
                {
                    DateFrom = dateFrom,
                    DateTo = dateTo,
                    Endpoint = normalizedEndpoint,
                    RouteTemplate = normalizedRouteTemplate,
                    Method = normalizedMethod,
                    Items = items
                }
            });
        }

        [HttpGet("endpoint-ranking")]
        public async Task<ActionResult<ApiResponse<ApiEndpointRankingResponse>>> GetEndpointRanking(
            [FromQuery] DateOnly dateFrom,
            [FromQuery] DateOnly dateTo,
            [FromQuery] string? method = null)
        {
            if (dateTo < dateFrom)
            {
                return BadRequest(new ApiResponse<object>
                {
                    Status = "FAIL",
                    Code = 400,
                    Data = new
                    {
                        message = "`dateTo` phải lớn hơn hoặc bằng `dateFrom`."
                    }
                });
            }

            var startUtc = dateFrom.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            var endExclusiveUtc = dateTo.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            var normalizedMethod = string.IsNullOrWhiteSpace(method)
                ? null
                : method.Trim().ToUpperInvariant();

            var query = _dbContext.ApiEndpointMinuteStats
                .AsNoTracking()
                .Where(x => x.BucketStartUtc >= startUtc && x.BucketStartUtc < endExclusiveUtc);

            if (!string.IsNullOrEmpty(normalizedMethod))
            {
                query = query.Where(x => x.Method == normalizedMethod);
            }

            var rows = await query
                .Select(x => new
                {
                    x.RouteTemplate,
                    x.RequestCount,
                    x.SlowCount,
                    x.ClientErrorCount,
                    x.ServerErrorCount,
                    x.TotalDurationMs,
                    x.MaxDurationMs
                })
                .ToListAsync();

            var items = rows
                .GroupBy(x => GetEndpointGroup(x.RouteTemplate))
                .Select(group =>
                {
                    var totalRequests = group.Sum(x => x.RequestCount);
                    var totalDurationMs = group.Sum(x => x.TotalDurationMs);
                    var clientErrors = group.Sum(x => x.ClientErrorCount);
                    var serverErrors = group.Sum(x => x.ServerErrorCount);

                    return new ApiEndpointRankingItemResponse
                    {
                        Endpoint = group.Key,
                        TotalRequests = totalRequests,
                        SlowRequests = group.Sum(x => x.SlowCount),
                        ClientErrorRequests = clientErrors,
                        ServerErrorRequests = serverErrors,
                        ErrorRequests = clientErrors + serverErrors,
                        AvgDurationMs = totalRequests == 0 ? 0 : (double)totalDurationMs / totalRequests,
                        MaxDurationMs = group.Max(x => x.MaxDurationMs)
                    };
                })
                .OrderByDescending(x => x.ServerErrorRequests)
                .ThenByDescending(x => x.ClientErrorRequests)
                .ThenByDescending(x => x.AvgDurationMs)
                .ThenByDescending(x => x.TotalRequests)
                .ToList();

            return Ok(new ApiResponse<ApiEndpointRankingResponse>
            {
                Status = "SUCCESS",
                Code = 200,
                Data = new ApiEndpointRankingResponse
                {
                    DateFrom = dateFrom,
                    DateTo = dateTo,
                    Method = normalizedMethod,
                    Items = items
                }
            });
        }

        private static string? NormalizeEndpoint(string? endpoint)
        {
            if (string.IsNullOrWhiteSpace(endpoint))
            {
                return null;
            }

            var value = endpoint.Trim().Trim('/');
            if (value.StartsWith("api/", StringComparison.OrdinalIgnoreCase))
            {
                value = value.Substring(4);
            }

            return string.IsNullOrWhiteSpace(value)
                ? null
                : value;
        }

        private static string NormalizeRouteTemplate(string routeTemplate)
        {
            var value = routeTemplate.Trim().Trim('/');
            return value.StartsWith("api/", StringComparison.OrdinalIgnoreCase)
                ? value
                : $"api/{value}";
        }

        private static string GetEndpointGroup(string routeTemplate)
        {
            if (string.IsNullOrWhiteSpace(routeTemplate))
            {
                return "unknown";
            }

            var value = routeTemplate.Trim().Trim('/');
            var parts = value.Split('/', StringSplitOptions.RemoveEmptyEntries);

            if (parts.Length >= 2 && parts[0].Equals("api", StringComparison.OrdinalIgnoreCase))
            {
                return $"api/{parts[1]}";
            }

            return parts.Length > 0 ? parts[0] : value;
        }
    }
}
