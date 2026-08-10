//using EbayClone.Constants;
//using EbayClone.dto;
//using EbayClone.dto.DisputeManagement.request;
//using EbayClone.dto.DisputeManagement.response;
//using EbayClone.Services.Interface;
//using Microsoft.AspNetCore.Authorization;
//using Microsoft.AspNetCore.Mvc;
//using System.Security.Claims;
//using System.Threading.Tasks;

//namespace EbayClone.Controllers.OrderManagement
//{
//    [Route("api/disputes")]
//    [ApiController]
//    public class DisputeController : ControllerBase
//    {
//        private readonly IDisputeService _disputeService;

//        public DisputeController(IDisputeService disputeService)
//        {
//            _disputeService = disputeService;
//        }

//        [Authorize]
//        [HttpPost("create")]
//        public async Task<ActionResult<ApiResponse<DisputeResponse>>> CreateDispute([FromBody] CreateDisputeRequest request)
//        {
//            int userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));

//            var result = await _disputeService.CreateDispute(request, userId);

//            return Ok(new ApiResponse<DisputeResponse>
//            {
//                Status = Success.DISPUTE_CREATED.Status,
//                Code = Success.DISPUTE_CREATED.Code,
//                Data = result
//            });
//        }
//        [Authorize(Roles = "Admin")]
//        [HttpGet("admin/all")]
//        public async Task<ActionResult<ApiResponse<List<DisputeResponse>>>> GetAllDisputesAdmin()
//        {
//            var result = await _disputeService.GetAllDisputes();
//            return Ok(new ApiResponse<List<DisputeResponse>>
//            {
//                Status = "Success",
//                Code = 200,
//                Data = result
//            });
//        }

//        [Authorize(Roles = "Admin")]
//        [HttpGet("admin/{id}")]
//        public async Task<ActionResult<ApiResponse<DisputeDetailResponse>>> GetDisputeDetailAdmin(int id)
//        {
//            var result = await _disputeService.GetDisputeDetail(id);
//            return Ok(new ApiResponse<DisputeDetailResponse>
//            {
//                Status = "Success",
//                Code = 200,
//                Data = result
//            });
//        }

//        [Authorize(Roles = "Admin")]
//        [HttpPost("admin/{id}/resolve")]
//        public async Task<ActionResult<ApiResponse<bool>>> ResolveDisputeAdmin(int id, [FromBody] ResolveDisputeRequest request)
//        {
//            var result = await _disputeService.ResolveDispute(id, request);
//            return Ok(new ApiResponse<bool>
//            {
//                Status = "Dispute resolved successfully",
//                Code = 200,
//                Data = result
//            });
//        }
//    }
//}
