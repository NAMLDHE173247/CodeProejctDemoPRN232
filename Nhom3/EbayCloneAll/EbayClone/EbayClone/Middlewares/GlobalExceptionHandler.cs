using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Mvc;
using EbayClone.CustomException;
using EbayClone.dto;
using EbayClone.Constants;

namespace EbayClone.Middlewares
{
    public class GlobalExceptionHandler 
    {
        private readonly RequestDelegate _next;
        public GlobalExceptionHandler(RequestDelegate next)
        {
            _next = next;
        }
        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (AppException ex)
            {
                    AppException appException = ex as AppException;
                    context.Items[HttpContextItemKeys.TelemetryExceptionType] = ex.GetType().Name;
                    context.Items[HttpContextItemKeys.TelemetryErrorCode] = appException.Code.ToString();
                    context.Response.StatusCode = ((int)appException.StatusCode);
                    await context.Response.WriteAsJsonAsync(new ApiResponse<Object>
                    {
                        Status = "Fail",
                        Code = appException.Code,
                        Data = new { message = appException.Message }
                    });
            }
            catch(Exception ex)
            {
                    context.Items[HttpContextItemKeys.TelemetryExceptionType] = ex.GetType().Name;
                    context.Items[HttpContextItemKeys.TelemetryErrorCode] = "666";
                    context.Response.StatusCode =StatusCodes.Status400BadRequest;
                    await context.Response.WriteAsJsonAsync(new ApiResponse<Object>
                    {
                        Status = "Fail",
                        Code = 666,
                        Data = new { message = "Lỗi không xác định: " + ex.Message + " | " + ex.InnerException?.Message }
                    });
            }
        }
    }
}
