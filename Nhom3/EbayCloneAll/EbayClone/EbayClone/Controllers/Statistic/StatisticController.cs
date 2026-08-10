using EbayClone.Constants;
using EbayClone.dto;
using EbayClone.dto.Statistic;
using EbayClone.Services.Interface;
using EbayClone.Ulties;
using EbayClone.Filters;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace EbayClone.Controllers.Statistic
{
    [Route("api/statistic")]
    [ApiController]
    [InternalIpFilter]
    [Authorize(Roles = AppRoles.SuperAdminOrAdmin)]
    public class StatisticController : ControllerBase
    {
        private readonly IStatisticService _statisticService;
        public StatisticController(IStatisticService statisticService)
        {
            _statisticService = statisticService;
        }

        [HttpGet("gmv")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetGMV(DateOnly start, string period)
        {
            var data = await _statisticService.GetGMV(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_GMV_SUCCESS.Code,
                Status = Success.GET_GMV_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("take-rate")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetTakeRate(DateOnly start, string period)
        {
            var data = await _statisticService.GetTakeRate(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_TAKE_RATE_SUCCESS.Code,
                Status = Success.GET_TAKE_RATE_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("repeat-purchase-rate")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetRepeatPurchaseRate(DateOnly start, string period)
        {
            var data = await _statisticService.GetRepeatPurchaseRate(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_REPEAT_PURCHASE_RATE_SUCCESS.Code,
                Status = Success.GET_REPEAT_PURCHASE_RATE_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("active-buyers-vs-sellers")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetActiveBuyersVsSellers(DateOnly start, string period)
        {
            var data = await _statisticService.GetActiveBuyersVsSellers(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_ACTIVE_BUYERS_VS_SELLERS_SUCCESS.Code,
                Status = Success.GET_ACTIVE_BUYERS_VS_SELLERS_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("retention-rate")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetSellerRetentionRate(DateOnly start)
        {
            var data = await _statisticService.GetSellerRetentionRate(start);
            var timeline = Ulti<object>.GetTimelineToNow(start, "month");
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_SELLER_RETENTION_RATE_SUCCESS.Code,
                Status = Success.GET_SELLER_RETENTION_RATE_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("average-items-per-seller")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetAverageItemsPerSeller(DateOnly start, string period)
        {
            var data = await _statisticService.GetAverageItemsPerSeller(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_AVERAGE_ITEMS_PER_SELLER_SUCCESS.Code,
                Status = Success.GET_AVERAGE_ITEMS_PER_SELLER_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("odr")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetODR(DateOnly start, string period)
        {
            var data = await _statisticService.GetODR(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_ODR_SUCCESS.Code,
                Status = Success.GET_ODR_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("dispute-rate")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetDisputeRate(DateOnly start, string period)
        {
            var data = await _statisticService.GetDisputeRate(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_DISPUTE_RATE_SUCCESS.Code,
                Status = Success.GET_DISPUTE_RATE_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }

        [HttpGet("aov")]
        public async Task<ActionResult<ApiResponse<StatisticResponse>>> GetAOV(DateOnly start, string period)
        {
            var data = await _statisticService.GetAOV(start, period);
            var timeline = Ulti<object>.GetTimelineToNow(start, period);
            return Ok(new ApiResponse<StatisticResponse>
            {
                Code = Success.GET_AOV_SUCCESS.Code,
                Status = Success.GET_AOV_SUCCESS.Status,
                Data = new StatisticResponse
                {
                    Data = data,
                    Timeline = timeline
                }
            });
        }
    }
}
