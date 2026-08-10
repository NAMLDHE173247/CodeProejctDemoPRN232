using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Mvc;
using System.Globalization;

[Route("api/analytics")]
[Route("analytics")]
[ApiController]
public class AnalysticsController : Controller
{
    private readonly IAnalysticsService _service;

    public AnalysticsController(IAnalysticsService service)
    {
        _service = service;
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders(DateTime? from, DateTime? to)
    {
        return Ok(await _service.GetOrderMetrics(from, to));
    }

    [HttpGet("conversion")]
    public async Task<IActionResult> GetConversion(DateTime? from, DateTime? to)
    {
        return Ok(await _service.GetConversionMetrics(from, to));
    }

    [HttpGet("revenue-legacy")]
    public async Task<IActionResult> GetRevenue(DateTime? from, DateTime? to)
    {
        return Ok(await _service.GetRevenueMetrics(from, to));
    }

    [HttpGet("funnel")]
    public async Task<IActionResult> GetFunnel(DateTime? from, DateTime? to)
    {
        return Ok(await _service.GetFunnelMetrics(from, to));
    }

    [HttpGet("revenue")]
    public async Task<IActionResult> GetRevenueAnalytics([FromQuery] string? startDate, [FromQuery] string? endDate)
    {

        if (string.IsNullOrWhiteSpace(startDate) || string.IsNullOrWhiteSpace(endDate))
            return BadRequest("Missing query params: startDate and endDate (format: YYYY-MM-DD).");

        if (!DateTime.TryParseExact(startDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var start))
            return BadRequest("Invalid startDate. Expected format: YYYY-MM-DD.");

        if (!DateTime.TryParseExact(endDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var end))
            return BadRequest("Invalid endDate. Expected format: YYYY-MM-DD.");

        try
        {
            return Ok(await _service.GetRevenueAnalytics(start, end));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("user-actions")]
    public async Task<IActionResult> GetUserActions([FromQuery] string? startDate, [FromQuery] string? endDate)
    {
        if (string.IsNullOrWhiteSpace(startDate) || string.IsNullOrWhiteSpace(endDate))
            return BadRequest("Missing query params: startDate and endDate (format: YYYY-MM-DD).");

        if (!DateTime.TryParseExact(startDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var start))
            return BadRequest("Invalid startDate. Expected format: YYYY-MM-DD.");

        if (!DateTime.TryParseExact(endDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var end))
            return BadRequest("Invalid endDate. Expected format: YYYY-MM-DD.");

        try
        {
            return Ok(await _service.GetUserActionsAnalytics(start, end));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("user-distribution")]
    public async Task<IActionResult> GetUserDistribution()
    {
        return Ok(await _service.GetUserDistributionAnalytics());
    }

    [HttpGet("reports")]
    public async Task<IActionResult> GetReports([FromQuery] string? startDate, [FromQuery] string? endDate)
    {
        if (string.IsNullOrWhiteSpace(startDate) || string.IsNullOrWhiteSpace(endDate))
            return BadRequest("Missing query params: startDate and endDate (format: YYYY-MM-DD).");

        if (!DateTime.TryParseExact(startDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var start))
            return BadRequest("Invalid startDate. Expected format: YYYY-MM-DD.");

        if (!DateTime.TryParseExact(endDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var end))
            return BadRequest("Invalid endDate. Expected format: YYYY-MM-DD.");

        try
        {
            return Ok(await _service.GetReportsAnalytics(start, end));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("order-rate")]
    public async Task<IActionResult> GetOrderRate([FromQuery] string? startDate, [FromQuery] string? endDate)
    {
        DateTime? start = null;
        DateTime? end = null;

        if (!string.IsNullOrWhiteSpace(startDate))
        {
            if (!DateTime.TryParseExact(startDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsedStart))
                return BadRequest("Invalid startDate. Expected format: YYYY-MM-DD.");
            start = parsedStart;
        }

        if (!string.IsNullOrWhiteSpace(endDate))
        {
            if (!DateTime.TryParseExact(endDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsedEnd))
                return BadRequest("Invalid endDate. Expected format: YYYY-MM-DD.");
            end = parsedEnd;
        }

        try
        {
            return Ok(await _service.GetOrderRateAnalytics(start, end));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("registrations")]
    public async Task<IActionResult> GetRegistrations([FromQuery] string? startDate, [FromQuery] string? endDate)
    {
        if (string.IsNullOrWhiteSpace(startDate) || string.IsNullOrWhiteSpace(endDate))
            return BadRequest("Missing query params: startDate and endDate (format: YYYY-MM-DD).");

        if (!DateTime.TryParseExact(startDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var start))
            return BadRequest("Invalid startDate. Expected format: YYYY-MM-DD.");

        if (!DateTime.TryParseExact(endDate, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var end))
            return BadRequest("Invalid endDate. Expected format: YYYY-MM-DD.");

        try
        {
            return Ok(await _service.GetRegistrationsAnalytics(start, end));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
}