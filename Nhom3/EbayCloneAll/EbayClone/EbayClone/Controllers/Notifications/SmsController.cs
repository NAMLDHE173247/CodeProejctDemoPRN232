using EbayClone.dto;
using EbayClone.dto.Sms.Request;
using EbayClone.dto.Sms.Response;
using EbayClone.Services.Interface;
using Microsoft.AspNetCore.Mvc;

namespace EbayClone.Controllers.Notifications
{
    [ApiController]
    [Route("api/sms")]
    public class SmsController : ControllerBase
    {
        private readonly ISmsSender _smsSender;
        private readonly ILogger<SmsController> _logger;

        public SmsController(ISmsSender smsSender, ILogger<SmsController> logger)
        {
            _smsSender = smsSender;
            _logger = logger;
        }
        [HttpPost("send")]
        public async Task<ActionResult<ApiResponse<SmsSendResult>>> SendSms(
            [FromBody] SendSmsRequest request,
            CancellationToken cancellationToken)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var result = await _smsSender.SendAsync(
                    request.ToPhoneNumber,
                    request.Message,
                    cancellationToken);

                return Ok(new ApiResponse<SmsSendResult>
                {
                    Status = "Success",
                    Code = 200,
                    Data = result
                });
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "SMS validation failed for phone number {ToPhoneNumber}", request.ToPhoneNumber);

                return BadRequest(new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 400,
                    Data = new { message = ex.Message }
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send SMS to {ToPhoneNumber}", request.ToPhoneNumber);

                return StatusCode(StatusCodes.Status502BadGateway, new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 502,
                    Data = new { message = "Failed to send SMS via Twilio." }
                });
            }
        }

        /// <summary>
        /// Generates a 6-digit OTP and sends it through Twilio SMS.
        /// </summary>
        [HttpPost("sendotp")]
        public async Task<ActionResult<ApiResponse<SmsSendResult>>> SendOtp(
            [FromBody] SendOtpSmsRequest request,
            CancellationToken cancellationToken)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var result = await _smsSender.SendOtpAsync(request.ToPhoneNumber, cancellationToken);

                result.Message = "OTP SMS sent successfully.";

                return Ok(new ApiResponse<SmsSendResult>
                {
                    Status = "Success",
                    Code = 200,
                    Data = result
                });
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, "OTP SMS validation failed for phone number {ToPhoneNumber}", request.ToPhoneNumber);

                return BadRequest(new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 400,
                    Data = new { message = ex.Message }
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send OTP SMS to {ToPhoneNumber}", request.ToPhoneNumber);

                return StatusCode(StatusCodes.Status502BadGateway, new ApiResponse<object>
                {
                    Status = "Error",
                    Code = 502,
                    Data = new { message = "Failed to send OTP SMS via Twilio." }
                });
            }
        }
    }
}
