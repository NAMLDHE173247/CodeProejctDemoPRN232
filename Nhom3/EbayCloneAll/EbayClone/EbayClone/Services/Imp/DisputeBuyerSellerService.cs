using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.Dispute.Request;
using EbayClone.dto.Dispute.Response;
using EbayClone.dto.DisputeBuyerSeller.Request;
using EbayClone.Enums;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Services.Interface;
using EbayClone.Queue;
using EbayClone.dto.common;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;
using EbayClone.Hub;
using System.Net;

namespace EbayClone.Services.Imp
{
    public class DisputeBuyerSellerService : IDisputeBuyerSellerService
    {
        private readonly SQLServerDBContext _context;
        private readonly IHubContext<DisputeHub> _hubContext;
        private readonly IEmailService _emailService;
        private readonly NotificationChannelQueue _notificationQueue;

        public DisputeBuyerSellerService(
            SQLServerDBContext context,
            IHubContext<DisputeHub> hubContext,
            IEmailService emailService,
            NotificationChannelQueue notificationQueue)
        {
            _context = context;
            _hubContext = hubContext;
            _emailService = emailService;
            _notificationQueue = notificationQueue;
        }

        // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        // PRIVATE HELPERS
        // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

        private async Task LogActionAsync(int disputeId, int performedById, string action, string? note = null)
        {
            var log = new DisputeLogs
            {
                DisputeId = disputeId,
                PerformedById = performedById,
                Action = action,
                Note = note,
                CreatedAt = DateTime.Now
            };
            _context.DisputeLogs.Add(log);
            await _context.SaveChangesAsync();
        }

        private async Task<Dispute> GetDisputeOrThrowAsync(int disputeId)
        {
            var dispute = await _context.Disputes.FindAsync(disputeId);
            if (dispute == null) throw new AppException(Fail.DISPUTE_NOT_FOUND);
            return dispute;
        }

        private async Task<Order> GetOrderOrThrowAsync(int orderId)
        {
            var order = await _context.Orders.FindAsync(orderId);
            if (order == null) throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);
            return order;
        }

        private async Task<Dispute> GetDisputeWithContextOrThrowAsync(int disputeId)
        {
            var dispute = await _context.Disputes
                .Include(d => d.RaisedBy)
                .Include(d => d.Order)
                    .ThenInclude(o => o.Buyer)
                .Include(d => d.Order)
                    .ThenInclude(o => o.Seller)
                .FirstOrDefaultAsync(d => d.Id == disputeId);

            if (dispute == null) throw new AppException(Fail.DISPUTE_NOT_FOUND);
            return dispute;
        }

        private async Task<DisputeDetailDto> BuildDisputeDetailDtoAsync(int disputeId)
        {
            var dispute = await _context.Disputes
                .Include(d => d.RaisedBy)
                .FirstOrDefaultAsync(d => d.Id == disputeId);

            if (dispute == null) throw new AppException(Fail.DISPUTE_NOT_FOUND);

            var evidences = await _context.DisputeEvidences
                .Include(e => e.UploadedBy)
                .Where(e => e.DisputeId == disputeId)
                .ToListAsync();

            return DisputeMapper.ToDetailDto(dispute, evidences);
        }

        private async Task BroadcastLatestDisputeLogAsync(int disputeId)
        {
            var log = await _context.DisputeLogs
                .Include(l => l.PerformedBy)
                .Where(l => l.DisputeId == disputeId)
                .OrderByDescending(l => l.CreatedAt)
                .FirstOrDefaultAsync();

            if (log == null)
                return;

            var logDto = DisputeMapper.ToLogDto(log);
            await _hubContext.Clients.Group(disputeId.ToString())
                .SendAsync("ReceiveDisputeMessage", logDto);
        }

        private async Task PushDisputeRealtimeAsync(int disputeId, Order? order = null)
        {
            var detail = await BuildDisputeDetailDtoAsync(disputeId);
            var listChangedPayload = new
            {
                detail.Id,
                detail.OrderId,
                detail.Status,
                detail.DisputeType,
                detail.CreateAt
            };

            await _hubContext.Clients.Group(disputeId.ToString())
                .SendAsync("ReceiveDisputeUpdated", detail);

            if (order == null)
                return;

            await _hubContext.Clients.Group(DisputeHub.GetOrderGroupName(order.Id))
                .SendAsync("ReceiveDisputeListChanged", listChangedPayload);

            if (detail.EscalatedToAdmin)
            {
                await _hubContext.Clients.Group(DisputeHub.GetAdminGroupName())
                    .SendAsync("ReceiveAdminDisputeChanged", detail);
            }

            var userGroups = new[]
            {
                DisputeHub.GetUserGroupName(order.BuyerId),
                DisputeHub.GetUserGroupName(order.SellerId)
            };

            await _hubContext.Clients.Groups(userGroups)
                .SendAsync("ReceiveDisputeUpdated", detail);

            await _hubContext.Clients.Groups(userGroups)
                .SendAsync("ReceiveDisputeListChanged", listChangedPayload);
        }

        private static string BuildOrderNotificationTitle(int orderId)
            => $"Cap nhat tranh chap don hang #{orderId}";

        private static string BuildOrderNotificationContent(int orderId, string actionDescription)
            => $"Don hang #{orderId} co cap nhat tranh chap moi. {actionDescription}";

        private async Task SendUserNotificationAsync(IEnumerable<int> targetUserIds, string title, string content, bool sendEmail = true)
        {
            var distinctIds = targetUserIds.Distinct().ToList();
            if (!distinctIds.Any())
                return;

            await _notificationQueue.QueueNotificationAsync(new NotificationMessage
            {
                TargetUserIds = distinctIds,
                Title = title,
                Content = content,
                SendEmail = sendEmail
            });
        }

        private async Task SendCounterpartyEmailAsync(Dispute dispute, int actorUserId, string actionTitle, string actionDescription)
        {
            var order = dispute.Order ?? throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);
            
            // Fix: Manual load recipient if navigation property is null to ensure Seller/Buyer gets email
            var recipient = actorUserId == order.BuyerId ? order.Seller : order.Buyer;
            if (recipient == null)
            {
                var recipientId = actorUserId == order.BuyerId ? order.SellerId : order.BuyerId;
                recipient = await _context.Users.FindAsync(recipientId);
            }

            if (recipient == null || string.IsNullOrWhiteSpace(recipient.Email))
                return;

            var actorRole = actorUserId == order.BuyerId ? "Người mua" : "Người bán";
            var subject = $"[EbayClone] Cập nhật tranh chấp đơn hàng #{order.Id}";
            var body = GetProfessionalDisputeEmailHtml(
                $"Cập nhật tranh chấp #{dispute.Id}",
                $"<p>{actorRole} vừa thực hiện một hành động mới trong tranh chấp của đơn hàng <strong>#{order.Id}</strong> của bạn.</p>",
                new Dictionary<string, string>
                {
                    { "Hành động", actionTitle },
                    { "Chi tiết", actionDescription },
                    { "Trạng thái hiện tại", statusVi.ContainsKey(dispute.Status) ? statusVi[dispute.Status] : dispute.Status }
                },
                "http://localhost:5173",
                "Xem chi tiết tranh chấp"
            );

            // Fire and forget email sending to return success response instantly in the background
            _ = Task.Run(async () =>
            {
                try
                {
                    await _emailService.SendAsync(recipient.Email!, subject, body);
                }
                catch (Exception ex)
                {
                    // Fail silently in background to avoid breaking the request if only email fails
                    Console.WriteLine($"[Email Service] Failed to send background email: {ex.Message}");
                }
            });
        }

        private string GetProfessionalDisputeEmailHtml(string title, string mainContent, Dictionary<string, string> details, string ctaLink, string ctaText)
        {
            var detailsHtml = string.Join("", details.Select(d => 
                $"<tr><td style='padding: 10px; border-bottom: 1px solid #eeeeee; font-weight: bold; width: 35%; color: #333333;'>{d.Key}:</td>" +
                $"<td style='padding: 10px; border-bottom: 1px solid #eeeeee; color: #333333;'>{WebUtility.HtmlEncode(d.Value)}</td></tr>"));

            return $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
</head>
<body style=""font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333333; margin: 0; padding: 0;"">
    <div style='max-width: 600px; margin: 20px auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;'>
        <div style='background-color: #0052cc; color: #ffffff; padding: 20px; text-align: center;'>
            <h1 style='margin: 0; font-size: 24px; color: #ffffff;'>EbayClone Dispute System</h1>
        </div>
        <div style='padding: 30px;'>
            <h2 style='color: #0052cc; margin-top: 0;'>{title}</h2>
            <div style='color: #333333;'>{mainContent}</div>
            <table style='width: 100%; border-collapse: collapse; margin-top: 20px;'>
                {detailsHtml}
            </table>
            <div style='text-align: center;'>
                <a href='{ctaLink}' style='display: inline-block; padding: 12px 24px; background-color: #0052cc; color: #ffffff !important; text-decoration: none; border-radius: 4px; font-weight: bold; margin-top: 20px;'>{ctaText}</a>
            </div>
            <p style='margin-top: 30px; color: #555555;'>Nếu bạn có bất kỳ câu hỏi nào, vui lòng liên hệ bộ phận hỗ trợ của chúng tôi.</p>
        </div>
        <div style='background-color: #f9f9f9; color: #777777; padding: 20px; text-align: center; font-size: 12px;'>
            &copy; {DateTime.Now.Year} EbayClone Project. All rights reserved.<br/>
            Đây là email tự động, vui lòng không phản hồi.
        </div>
    </div>
</body>
</html>";
        }
        
        private async Task SendTrackingEmailAsync(Dispute dispute, int actorUserId, string trackingInfo)
        {
            var order = dispute.Order ?? await _context.Orders.FindAsync(dispute.OrderId);
            if (order == null) return;
            
            var recipient = actorUserId == order.BuyerId ? order.Seller : order.Buyer;
            if (recipient == null)
            {
                var recipientId = actorUserId == order.BuyerId ? order.SellerId : order.BuyerId;
                recipient = await _context.Users.FindAsync(recipientId);
            }

            if (recipient == null || string.IsNullOrWhiteSpace(recipient.Email))
                return;

            string trackingLink = trackingInfo.StartsWith("http") ? trackingInfo : $"https://17track.net/en/track?nums={trackingInfo}";
            
            var subject = $"[EbayClone] Người bán đã gửi mã vận đơn cho đơn hàng #{order.Id}";
            var body = GetProfessionalDisputeEmailHtml(
                $"Cập nhật mã vận đơn",
                $"<p>Người bán vừa cung cấp mã vận đơn cho đơn hàng <strong>#{order.Id}</strong> của bạn.</p>" + 
                $"<p>Bạn có thể <a href='{trackingLink}' target='_blank' style='color: #0052cc; font-weight: bold; text-decoration: underline;'>nhấn vào đây để xem tracking</a>.</p>",
                new Dictionary<string, string>
                {
                    { "Mã vận đơn", trackingInfo },
                    { "Trạng thái", "Đã có tracking" }
                },
                "http://localhost:5173",
                "Tới tranh chấp"
            );

            _ = Task.Run(async () =>
            {
                try
                {
                    await _emailService.SendAsync(recipient.Email!, subject, body);
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[Email Service] Failed to send tracking email: {ex.Message}");
                }
            });
        }

        private async Task SendAdminActionEmailAsync(int disputeId, IEnumerable<int> targetUserIds, string actionTitle, string actionDescription)
        {
            var dispute = await GetDisputeWithContextOrThrowAsync(disputeId);
            var order = dispute.Order ?? throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);

            foreach (var userId in targetUserIds)
            {
                var user = userId == order.BuyerId ? order.Buyer : (userId == order.SellerId ? order.Seller : null);
                if (user == null || string.IsNullOrWhiteSpace(user.Email)) continue;

                var subject = $"[Admin] Thông báo tranh chấp đơn hàng #{order.Id}";
                var body = GetProfessionalDisputeEmailHtml(
                    $"Thông báo từ Quản trị viên",
                    $"<p>Quản trị viên vừa thực hiện một hành động trong tranh chấp đơn hàng <strong>#{order.Id}</strong> của bạn.</p>",
                    new Dictionary<string, string>
                    {
                        { "Hành động của Admin", actionTitle },
                        { "Ghi chú/Quyết định", actionDescription },
                        { "Trạng thái tranh chấp", statusVi.ContainsKey(dispute.Status) ? statusVi[dispute.Status] : dispute.Status }
                    },
                    "http://localhost:5173",
                    "Xem chi tiết tại đây"
                );

                // Fire and forget email sending to avoid blocking the Admin for long SMTP waits
                string emailTo = user.Email!;
                _ = Task.Run(async () =>
                {
                    try
                    {
                        await _emailService.SendAsync(emailTo!, subject, body);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[Admin Email Service] Background email failed: {ex.Message}");
                    }
                });
            }
        }

        private static readonly Dictionary<string, string> statusVi = new Dictionary<string, string>
        {
            { "Pending", "Đang chờ" },
            { "Processing", "Đang xử lý" },
            { "EscalatedToAdmin", "Đã khiếu nại lên Admin" },
            { "AdminDecisionMade", "Admin đã ra quyết định" },
            { "AwaitingSellerTracking", "Chờ Seller cập nhật vận đơn" },
            { "RefundRequested", "Đã yêu cầu hoàn tiền" },
            { "RefundApproved", "Đã duyệt hoàn tiền" },
            { "Resolved", "Đã giải quyết" },
            { "Rejected", "Bị từ chối" },
            { "Cancelled", "Đã hủy" }
        };

        private async Task NotifyCounterpartyAsync(Dispute dispute, int actorUserId, string actionTitle, string actionDescription)
        {
            var order = dispute.Order ?? throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);
            var recipientId = actorUserId == order.BuyerId ? order.SellerId : order.BuyerId;
            await SendUserNotificationAsync(
                new[] { recipientId },
                BuildOrderNotificationTitle(order.Id),
                BuildOrderNotificationContent(order.Id, actionDescription));
        }

        private async Task NotifyParticipantsAsync(Dispute dispute, string actionTitle, string actionDescription)
        {
            var order = dispute.Order ?? throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);
            await SendUserNotificationAsync(
                new[] { order.BuyerId, order.SellerId },
                BuildOrderNotificationTitle(order.Id),
                BuildOrderNotificationContent(order.Id, actionDescription));
        }

        private async Task FinalizeUserActionAsync(int disputeId, int actorUserId, string actionTitle, string actionDescription, bool sendEmail = true)
        {
            var dispute = await GetDisputeWithContextOrThrowAsync(disputeId);
            var order = dispute.Order ?? throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);

            await PushDisputeRealtimeAsync(disputeId, order);
            await BroadcastLatestDisputeLogAsync(disputeId);
            await NotifyCounterpartyAsync(dispute, actorUserId, actionTitle, actionDescription);
            
            if (sendEmail)
            {
                await SendCounterpartyEmailAsync(dispute, actorUserId, actionTitle, actionDescription);
            }
        }

        private async Task FinalizeAdminActionAsync(int disputeId, string actionTitle, string actionDescription)
        {
            var dispute = await GetDisputeWithContextOrThrowAsync(disputeId);
            var order = dispute.Order ?? throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);

            await PushDisputeRealtimeAsync(disputeId, order);
            await BroadcastLatestDisputeLogAsync(disputeId);
            await NotifyParticipantsAsync(dispute, actionTitle, actionDescription);
            await SendAdminActionEmailAsync(disputeId, new[] { order.BuyerId, order.SellerId }, actionTitle, actionDescription);
        }

        // ——————————————————————————————————————————————————————————————————
        // BUYER ACTIONS
        // ——————————————————————————————————————————————————————————————————

        /// <summary>
        /// Buyer or Seller tạo tranh chấp.
        /// </summary>
        public async Task<DisputeDetailDto> CreateDisputeAsync(int userId, CreateDisputeRequestDto request)
        {
            var order = await GetOrderOrThrowAsync(request.OrderId);

            if (order.BuyerId != userId && order.SellerId != userId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            if (order.BuyerId == userId && order.Status != (int)OrderStatus.Deliveried) // 5 = Delivered
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, "Chỉ có thể tạo tranh chấp khi đơn hàng đã được giao (Trạng thái: Đã giao đến).");

            bool hasActiveDispute = await _context.Disputes.AnyAsync(d =>
                d.OrderId == request.OrderId &&
                d.Status != "Resolved" && d.Status != "Cancelled" && d.Status != "Rejected");

            if (hasActiveDispute)
                throw new AppException(System.Net.HttpStatusCode.BadRequest, 400, "Đơn hàng này đã có một tranh chấp đang được xử lý.");

            var dispute = new Dispute
            {
                OrderId = request.OrderId,
                RaisedById = userId,
                Reason = request.Reason,
                Description = request.Description,
                Status = "Pending",
                DisputeType = request.DisputeType,
                ProductId = request.ProductId,
                CreateAt = DateTime.Now
            };

            _context.Disputes.Add(dispute);
            await _context.SaveChangesAsync();

            if (request.EvidenceImages != null && request.EvidenceImages.Any())
            {
                var evidences = new List<DisputeEvidence>();
                string roleLocal = order.BuyerId == userId ? "Buyer" : "Seller";
                
                foreach (var url in request.EvidenceImages)
                {
                    string fileUrl = url;
                    if (!string.IsNullOrEmpty(url) && url.StartsWith("data:image"))
                    {
                        var folderPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "disputes");
                        if (!Directory.Exists(folderPath)) Directory.CreateDirectory(folderPath);

                        var base64Data = url.Substring(url.IndexOf(",") + 1);
                        var imageBytes = Convert.FromBase64String(base64Data);
                        var extension = url.Contains("image/png") ? ".png" : (url.Contains("image/jpeg") ? ".jpg" : ".gif");
                        var fileName = Guid.NewGuid().ToString() + extension;
                        var filePath = Path.Combine(folderPath, fileName);

                        await File.WriteAllBytesAsync(filePath, imageBytes);
                        fileUrl = "/uploads/disputes/" + fileName;
                    }

                    evidences.Add(new DisputeEvidence
                    {
                        DisputeId = dispute.Id,
                        FileUrl = fileUrl,
                        FileType = "Image", // Required field
                        UploadedById = userId,
                        UploadedAt = DateTime.Now
                    });

                    // Log images as messages as well so they appear in the chat panel
                    string logMsg = fileUrl.StartsWith("http") ? $"[IMAGE]{fileUrl}" : $"[IMAGE]http://localhost:5001{fileUrl}";
                    await LogActionAsync(dispute.Id, userId, $"{roleLocal} gửi ảnh bằng chứng", logMsg);
                }

                _context.DisputeEvidences.AddRange(evidences);
                await _context.SaveChangesAsync();
            }

            string finalRole = order.BuyerId == userId ? "Buyer" : "Seller";
            await LogActionAsync(dispute.Id, userId, $"{finalRole} Tạo Tranh Chấp", request.Reason);
            
            await FinalizeUserActionAsync(dispute.Id, userId, $"{finalRole} tạo tranh chấp", request.Reason);
            return await BuildDisputeDetailDtoAsync(dispute.Id);
        }

        /// <summary>
        /// Buyer phản hồi tranh chấp (INR hoặc INAD):
        ///   - ContinueWaiting (INR): Seller có 3 ngày để gửi tracking → AwaitingSellerTracking.
        ///   - ContinueWaiting (INAD): Tiếp tục chờ seller phản hồi → Processing.
        ///   - RequestRefund: Yêu cầu hoàn tiền đầy đủ (áp dụng cho cả INR và INAD).
        /// </summary>
        public async Task<bool> BuyerRespondAsync(int disputeId, int buyerId, BuyerDisputeChoice choice)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.EscalatedToAdmin)
                throw new AppException(Fail.DISPUTE_ALREADY_ESCALATED);

            // Bỏ lock disputeType, cho phép cả INAD
            // if (dispute.DisputeType != "ItemNotReceived")
            //     throw new AppException(Fail.DISPUTE_WRONG_TYPE);

            var allowedStatuses = new[] { "Pending", "AwaitingSellerTracking", "TrackingProvided" };
            if (!allowedStatuses.Contains(dispute.Status))
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            var order = await GetOrderOrThrowAsync(dispute.OrderId);
            if (order.BuyerId != buyerId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            dispute.BuyerChoice = choice.ToString();

            if (choice == BuyerDisputeChoice.ContinueWaiting)
            {
                // Luôn cập nhật thời hạn 3 ngày cho Seller dù là INR hay INAD
                dispute.SellerResponseDeadline = DateTime.Now.AddDays(3);

                if (dispute.DisputeType == "ItemNotReceived")
                {
                    if (dispute.RaisedById != buyerId)
                        throw new AppException(System.Net.HttpStatusCode.BadRequest, 400,
                            "Chỉ buyer là người tạo tranh chấp mới được chọn tiếp tục đợi tracking 3 ngày.");

                    dispute.Status = "AwaitingSellerTracking";
                    await LogActionAsync(disputeId, buyerId, "Buyer Chọn Tiếp Tục Đợi",
                        "Seller có 3 ngày để cung cấp thông tin tracking.");
                }
                else
                {
                    // INAD case
                    dispute.Status = "Processing";
                    await LogActionAsync(disputeId, buyerId, "Buyer Tiếp Tục Chờ Seller Phản Hồi",
                        "Seller có 3 ngày để giải quyết tranh chấp hàng không như mô tả.");
                }
            }
            else
            {
                dispute.Status = "RefundRequested";
                await LogActionAsync(disputeId, buyerId, "Buyer Yêu Cầu Hoàn Tiền",
                    "Buyer yêu cầu hoàn tiền đầy đủ.");
            }

            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();
            await FinalizeUserActionAsync(disputeId, buyerId, "Buyer phan hoi tranh chap", $"Lua chon: {choice}");
            return true;
        }

      
        public async Task<bool> EscalateToAdminAsync(int disputeId, int buyerId)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            var order = await GetOrderOrThrowAsync(dispute.OrderId);
            if (order.BuyerId != buyerId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            if (dispute.EscalatedToAdmin)
                throw new AppException(Fail.DISPUTE_ALREADY_ESCALATED);

            // Kiểm tra 3 ngày đã qua chưa (nếu có deadline Seller)
            if (dispute.SellerResponseDeadline.HasValue && dispute.SellerResponseDeadline.Value > DateTime.Now)
                throw new AppException(Fail.DISPUTE_SELLER_DEADLINE_NOT_PASSED);

            // Chỉ cho leo thang khi đang ở trạng thái chưa giải quyết
            var allowedStatuses = new[]
            {
                "AwaitingSellerTracking", "RefundRequested", "RefundDenied",
                "PartialRefundOffered", "Pending", "Processing"
            };
            if (!allowedStatuses.Contains(dispute.Status))
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            dispute.EscalatedToAdmin = true;
            dispute.Status = "EscalatedToAdmin";
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, buyerId, "Buyer Nhờ Admin Can Thiệp",
                "Hai bên không giải quyết được trong 3 ngày — Admin can thiệp.");
            await FinalizeUserActionAsync(disputeId, buyerId, "Leo thang tranh chap", "Buyer da yeu cau admin can thiep cho don hang nay.");
            return true;
        }

        /// <summary>
        /// Buyer chọn chấp nhận hoặc tiếp tục tranh chấp sau khi Admin đưa ra quyết định.
        /// </summary>
        public async Task<bool> BuyerChooseEscalationAsync(int disputeId, int buyerId, BuyerEscalationChoice choice, string? note)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            var order = await GetOrderOrThrowAsync(dispute.OrderId);
            if (order.BuyerId != buyerId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            // Admin phải đã đưa ra quyết định trước
            if (dispute.Status != "AdminDecisionMade" && dispute.Status != "Resolved")
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            dispute.BuyerEscalationChoice = choice.ToString();

            if (choice == BuyerEscalationChoice.AcceptResolution)
            {
                dispute.Status = "Resolved";
                dispute.ResolvedAt = DateTime.Now;
                await LogActionAsync(disputeId, buyerId, "Buyer Chấp Nhận Kết Quả Admin",
                    note ?? "Buyer Người mua đồng ý với quyết định của Admin.");
            }
            else
            {
                dispute.Status = "Appealed";
                await LogActionAsync(disputeId, buyerId, "Buyer tiếp tục tranh chấp",
                    note ?? "Buyer không đồng ý với quyết định của Admin, yêu cầu xem xét lại.");
            }

            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();
            await FinalizeUserActionAsync(disputeId, buyerId, "Buyer cap nhat lua chon sau quyet dinh admin", $"Lua chon: {choice}");
            return true;
        }

        // ——————————————————————————————————————————————————————————————————
        // SELLER ACTIONS
        // ——————————————————————————————————————————————————————————————————

        /// <summary>
        /// Seller cung cấp thông tin tracking trong vòng 3 ngày.
        /// Thường dùng cho INR, nhưng cũng có thể dùng cho INAD nếu cần gửi thay thế/linh kiện.
        /// </summary>
        public async Task<bool> SellerProvideTrackingAsync(int disputeId, int sellerId, SellerProvideTrackingDto dto)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.EscalatedToAdmin)
                throw new AppException(Fail.DISPUTE_ALREADY_ESCALATED);

            if (dispute.Status != "AwaitingSellerTracking" && dispute.Status != "RefundRequested" && dispute.Status != "Processing")
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            var order = await GetOrderOrThrowAsync(dispute.OrderId);
            if (order.SellerId != sellerId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            if (dispute.Status == "AwaitingSellerTracking"
                && dispute.SellerResponseDeadline.HasValue
                && dispute.SellerResponseDeadline.Value < DateTime.Now)
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            dispute.SellerTrackingInfo = dto.TrackingInfo;
            dispute.Status = "TrackingProvided";
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();
            await FinalizeUserActionAsync(disputeId, sellerId, "Seller cung cap tracking", $"Tracking: {dto.TrackingInfo}", sendEmail: false);

            await LogActionAsync(disputeId, sellerId, "Seller Cung Cấp Tracking",
                $"Tracking: {dto.TrackingInfo}. {dto.Note}");
            await BroadcastLatestDisputeLogAsync(disputeId);
            

            await SendTrackingEmailAsync(dispute, sellerId, dto.TrackingInfo);
            return true;
        }

     
        public async Task<bool> SellerSendReplacementAsync(int disputeId, int sellerId, string? note)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.Status != "AwaitingSellerTracking" && dispute.Status != "RefundRequested" && dispute.Status != "Processing")
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            var order = await GetOrderOrThrowAsync(dispute.OrderId);
            if (order.SellerId != sellerId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            dispute.Status = "ReplacementSent";
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();
            await FinalizeUserActionAsync(disputeId, sellerId, "Seller gui hang thay te", note ?? "Seller da gui hang thay the cho buyer.");

            await LogActionAsync(disputeId, sellerId, "gửi hàng thay thế.",
                note ?? "Seller đã gửi sản phẩm thay thế cho Buyer.");
            return true;
        }


        public async Task<bool> SellerContactBuyerAsync(int disputeId, int sellerId, string message)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);
            if (dispute.EscalatedToAdmin)
                throw new AppException(Fail.DISPUTE_ALREADY_ESCALATED);
            var order = await _context.Orders.FindAsync(dispute.OrderId);
            if (order == null || order.SellerId != sellerId)
                throw new AppException(System.Net.HttpStatusCode.Forbidden, 403, "Bạn không có quyền thực hiện hành động này.");

            string savedMessage = message;
            if (!string.IsNullOrEmpty(message) && message.StartsWith("data:image"))
            {
                try
                {
                    var headerEnd = message.IndexOf(';');
                    var mediaType = headerEnd > 5 ? message.Substring(5, headerEnd - 5) : "image/jpeg";
                    var ext = "." + mediaType.Split('/').Last();
                    if (ext.Length > 10 || ext.Length < 4) ext = ".jpg";
                    var pureBase64 = message.Substring(message.IndexOf(',') + 1);
                    var bytes = Convert.FromBase64String(pureBase64);
                    var folder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "disputes");
                    if (!Directory.Exists(folder)) Directory.CreateDirectory(folder);
                    var fileName = $"{Guid.NewGuid()}{ext}";
                    var filePath = Path.Combine(folder, fileName);
                    await System.IO.File.WriteAllBytesAsync(filePath, bytes);
                    savedMessage = $"[IMAGE]http://localhost:5001/uploads/disputes/{fileName}";
                }
                catch { } // fallback to raw string if saving fails
            }

            var log = new DisputeLogs
            {
                DisputeId = disputeId,
                Action = "Seller Liên Hệ Buyer",
                PerformedById = sellerId,
                Note = savedMessage
            };

            await _context.DisputeLogs.AddAsync(log);
            await _context.SaveChangesAsync();

            // Only broadcast via FinalizeUserActionAsync to avoid duplicate messages
            await FinalizeUserActionAsync(disputeId, sellerId, "Seller gui tin nhan tranh chap", log.Note ?? "", sendEmail: false);

            return true;
        }

        /// <summary>
        /// Buyer liên hệ trực tiếp Seller bằng ghi chú trong hệ thống.
        /// </summary>
        public async Task<bool> BuyerContactSellerAsync(int disputeId, int buyerId, string message)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);
            if (dispute.EscalatedToAdmin)
                throw new AppException(Fail.DISPUTE_ALREADY_ESCALATED);
            var order = await _context.Orders.FindAsync(dispute.OrderId);
            if (order == null || order.BuyerId != buyerId)
                throw new AppException(System.Net.HttpStatusCode.Forbidden, 403, "Bạn không có quyền thực hiện hành động này.");

            string savedMessage = message;
            if (!string.IsNullOrEmpty(message) && message.StartsWith("data:image"))
            {
                try
                {
                    var headerEnd = message.IndexOf(';');
                    var mediaType = headerEnd > 5 ? message.Substring(5, headerEnd - 5) : "image/jpeg";
                    var ext = "." + mediaType.Split('/').Last();
                    if (ext.Length > 10 || ext.Length < 4) ext = ".jpg";
                    var pureBase64 = message.Substring(message.IndexOf(',') + 1);
                    var bytes = Convert.FromBase64String(pureBase64);
                    var folder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "disputes");
                    if (!Directory.Exists(folder)) Directory.CreateDirectory(folder);
                    var fileName = $"{Guid.NewGuid()}{ext}";
                    var filePath = Path.Combine(folder, fileName);
                    await System.IO.File.WriteAllBytesAsync(filePath, bytes);
                    savedMessage = $"[IMAGE]http://localhost:5001/uploads/disputes/{fileName}";
                }
                catch { } // fallback to raw string if saving fails
            }

            var log = new DisputeLogs
            {
                DisputeId = disputeId,
                Action = "Buyer liên hệ Seller",
                PerformedById = buyerId,
                Note = savedMessage
            };

            await _context.DisputeLogs.AddAsync(log);
            await _context.SaveChangesAsync();

            // Only broadcast via FinalizeUserActionAsync to avoid duplicate messages
            await FinalizeUserActionAsync(disputeId, buyerId, "Buyer gui tin nhan tranh chap", log.Note ?? "", sendEmail: false);

            return true;
        }

        /// <summary>
        /// Seller phản hồi yêu cầu hoàn tiền (INAD).
        ///   a) Hàng hư hỏng do buyer → từ chối hoặc khấu trừ 1 phần.
        ///   b) Lý do khác (nhầm size, hết nhu cầu...) → khuyến khích hoàn nhưng tùy seller.
        ///   c) Seller có bằng chứng đã ship → không hoàn tiền.
        ///   d) Yêu cầu trả hàng → set ReturnDeadline 15 ngày.
        /// </summary>
        public async Task<bool> SellerRefundResponseAsync(int disputeId, int sellerId, SellerRefundResponseDto dto)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.EscalatedToAdmin)
                throw new AppException(Fail.DISPUTE_ALREADY_ESCALATED);

            var validStatuses = new[] { "Pending", "Processing", "AwaitingSellerTracking", "RefundRequested" };
            if (!validStatuses.Contains(dispute.Status))
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            var order = await GetOrderOrThrowAsync(dispute.OrderId);
            if (order.SellerId != sellerId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            if (dto.HasShippingProof)
            {
                dispute.Status = "Resolved";
                dispute.ResolvedAt = DateTime.Now;
                _context.Disputes.Update(dispute);
                await _context.SaveChangesAsync();
                await FinalizeUserActionAsync(disputeId, sellerId, "Seller chung minh da gui hang", "Seller da cung cap bang chung giao hang.");
                await LogActionAsync(disputeId, sellerId, "Seller chứng minh đã gửi hàng",
                    "Seller có bằng chứng hàng đã được chuyển đi đúng — không hoàn tiền.");
                return true;
            }

            if (dto.AcceptRefund)
            {
                dispute.Status = "RefundApproved";
                dispute.ResolvedAt = DateTime.Now;
                _context.Disputes.Update(dispute);

                var payment = await _context.Payments
                    .Where(p => p.OrderId == order.Id)
                    .OrderByDescending(p => p.PaidAt)
                    .FirstOrDefaultAsync();
                if (payment != null)
                {
                    payment.Status = "Refunded";
                    order.Status = (int)OrderStatus.Refunded; // 7 = Refunded
                    _context.Payments.Update(payment);
                    _context.Orders.Update(order);
                }

                await _context.SaveChangesAsync();
                await FinalizeUserActionAsync(disputeId, sellerId, "Seller chap nhan hoan tien", "Seller da chap nhan hoan tien cho buyer.");
                await LogActionAsync(disputeId, sellerId, "Seller chap nhan hoan tien",
                    "Seller đồng ý hoàn tiền đầy đủ cho Buyer.");
                return true;
            }

            if (dto.PartialDeductionAmount.HasValue && dto.PartialDeductionAmount.Value > 0)
            {
                dispute.Status = "PartialRefundOffered";
                dispute.ReturnDeadline = DateTime.Now.AddDays(15);
                _context.Disputes.Update(dispute);
                await _context.SaveChangesAsync();
                await FinalizeUserActionAsync(disputeId, sellerId, "Seller de xuat hoan tien mot phan", $"So tien khau tru: {dto.PartialDeductionAmount:F2}");
                await LogActionAsync(disputeId, sellerId, "Seller đề xuất hoàn một phần",
                    $"Seller khấu trừ»« {dto.PartialDeductionAmount:F2} lý do: {dto.Reason}. Buyer có 15 ngày để trả hàng.\"");
                return true;
            }

            dispute.Status = "RefundDenied";
            dispute.ReturnDeadline = DateTime.Now.AddDays(15); 
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();
            await FinalizeUserActionAsync(disputeId, sellerId, "Seller tu choi hoan tien", dto.Reason ?? "Seller khong cung cap ly do.");
            await LogActionAsync(disputeId, sellerId, "Seller từ chối hoàn tiền",
                $"Lý do: {dto.Reason ?? "Không cung cấp lý do"}. Người mua có 15 ngày để trả hàng nếu muốn.");
            return true;
        }

        // ——————————————————————————————————————————————————————————————————
        // SYSTEM / SHARED ACTIONS
        // ——————————————————————————————————————————————————————————————————

        /// <summary>
        /// Đóng case trả hàng nếu Buyer không trả hàng trong 15 ngày.
        /// Buyer được bảo vệ hoàn toàn khỏi tiêu cực của tranh chấp này.
        /// </summary>
        public async Task<bool> CloseReturnRequestAsync(int disputeId, int performedById)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            var validStatuses = new[] { "RefundDenied", "PartialRefundOffered" };
            if (!validStatuses.Contains(dispute.Status))
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            if (!dispute.ReturnDeadline.HasValue || dispute.ReturnDeadline.Value > DateTime.Now)
                throw new AppException(Fail.DISPUTE_RETURN_STILL_OPEN);

            dispute.Status = "ClosedReturnExpired";
            dispute.ResolvedAt = DateTime.Now;
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();
            await FinalizeUserActionAsync(disputeId, performedById, "Dong yeu cau tra hang", "Yeu cau tra hang da dong do qua han.");

            await LogActionAsync(disputeId, performedById, "Case đóng — hết hạn trả hàng",
                "Buyer không trả hàng trong 15 ngày — case đóng. Buyer được bảo vệ hoàn toàn khỏi tiêu cực tranh chấp.");
            return true;
        }

        public async Task<bool> AddEvidenceAsync(int disputeId, int userId, AddEvidenceRequestDto request)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.Status != "Pending" && dispute.Status != "Processing" && dispute.Status != "Appealed"
                && dispute.Status != "AwaitingSellerTracking" && dispute.Status != "EscalatedToAdmin")
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            var evidence = new DisputeEvidence
            {
                DisputeId = disputeId,
                FileUrl = request.FileUrl,
                FileType = request.FileType,
                UploadedById = userId,
                UploadedAt = DateTime.Now
            };

            _context.DisputeEvidences.Add(evidence);
            await _context.SaveChangesAsync();
            
            string logMsg = request.FileType.ToLower().Contains("image") ? $"[IMAGE]{request.FileUrl}" : $"Đã thêm bằng chứng loại {request.FileType}.";
            await LogActionAsync(disputeId, userId, "Thêm bằng chứng", logMsg);
            await FinalizeUserActionAsync(disputeId, userId, "Thêm bằng chứng tranh chấp", logMsg, sendEmail: false);
            return true;
        }

        public async Task<bool> CancelDisputeAsync(int disputeId, int userId)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.RaisedById != userId)
                throw new AppException(Fail.DISPUTE_NOT_ALLOWED);

            if (dispute.Status == "Resolved" || dispute.Status == "Cancelled")
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            dispute.Status = "Cancelled";
            dispute.ResolvedAt = DateTime.Now;
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, userId, "Hủy tranh chấp");
            await FinalizeUserActionAsync(disputeId, userId, "Huy tranh chap", "Tranh chap cua don hang nay da duoc huy.");
            return true;
        }

        public async Task<IEnumerable<DisputeDetailDto>> GetMyDisputesAsync(int userId)
        {
            var disputes = await _context.Disputes
                .Include(d => d.RaisedBy)
                .Where(d => d.RaisedById == userId
                    || _context.Orders.Any(o => o.Id == d.OrderId
                        && (o.BuyerId == userId || o.SellerId == userId)))
                .ToListAsync();

            var result = new List<DisputeDetailDto>();
            foreach (var dispute in disputes)
            {
                var ev = await _context.DisputeEvidences
                    .Include(e => e.UploadedBy)
                    .Where(e => e.DisputeId == dispute.Id)
                    .ToListAsync();
                result.Add(DisputeMapper.ToDetailDto(dispute, ev));
            }
            return result;
        }

        public async Task<DisputeDetailDto> GetDisputeDetailAsync(int disputeId, int userId)
        {
            var dispute = await _context.Disputes
                .Include(d => d.RaisedBy)
                .FirstOrDefaultAsync(d => d.Id == disputeId);

            if (dispute == null) throw new AppException(Fail.DISPUTE_NOT_FOUND);

            var ev = await _context.DisputeEvidences
                .Include(e => e.UploadedBy)
                .Where(e => e.DisputeId == disputeId)
                .ToListAsync();

            return DisputeMapper.ToDetailDto(dispute, ev);
        }

        public async Task<IEnumerable<DisputeLogDto>> GetDisputeLogsAsync(int disputeId)
        {
            var logs = await _context.DisputeLogs
                .Include(l => l.PerformedBy)
                .Where(l => l.DisputeId == disputeId)
                .OrderBy(l => l.CreatedAt)   // ascending for chat
                .ToListAsync();

            bool dirty = false;

            // â”€â”€ Lazy migration: convert any stuck base64 notes to real files â”€â”€
            foreach (var log in logs)
            {
                if (!string.IsNullOrEmpty(log.Note) && log.Note.StartsWith("data:image"))
                {
                    try
                    {
                        var base64 = log.Note;
                        // Parse extension from  data:image/png;base64,...
                        var headerEnd = base64.IndexOf(';');
                        var mediaType = headerEnd > 5 ? base64.Substring(5, headerEnd - 5) : "image/jpeg";
                        var ext = "." + mediaType.Split('/').Last();
                        if (ext.Length > 10 || ext.Length < 4) ext = ".jpg";

                        var pureBase64 = base64.Substring(base64.IndexOf(',') + 1);
                        var bytes = Convert.FromBase64String(pureBase64);

                        var folder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "disputes");
                        if (!Directory.Exists(folder)) Directory.CreateDirectory(folder);

                        var fileName = $"{Guid.NewGuid()}{ext}";
                        var filePath = Path.Combine(folder, fileName);
                        await System.IO.File.WriteAllBytesAsync(filePath, bytes);

                        log.Note = $"[IMAGE]http://localhost:5001/uploads/disputes/{fileName}";
                        dirty = true;
                    }
                    catch
                    {
                        // If migration fails, leave the entry as-is
                    }
                }
            }

            if (dirty)
                await _context.SaveChangesAsync();

            return logs.Select(DisputeMapper.ToLogDto);
        }

        // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        // ADMIN ACTIONS
        // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

        public async Task<IEnumerable<DisputeDetailDto>> GetAllDisputesAsync()
        {
            var disputes = await _context.Disputes
                .Include(d => d.RaisedBy)
                .Where(d => d.EscalatedToAdmin)
                .OrderByDescending(d => d.CreateAt)
                .ToListAsync();

            var result = new List<DisputeDetailDto>();
            foreach (var dispute in disputes)
            {
                var ev = await _context.DisputeEvidences
                    .Include(e => e.UploadedBy)
                    .Where(e => e.DisputeId == dispute.Id)
                    .ToListAsync();
                result.Add(DisputeMapper.ToDetailDto(dispute, ev));
            }
            return result;
        }

        public async Task<bool> TakeDisputeAsync(int disputeId, int adminId)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.Status != "Pending" && dispute.Status != "EscalatedToAdmin")
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            dispute.Status = "Processing";
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, adminId, "Admin Nháº­n Xá»­ LĂ½ Tranh Cháº¥p");
            await FinalizeAdminActionAsync(disputeId, "Admin nhan xu ly", "Admin da tiep nhan xu ly tranh chap cua don hang nay.");
            return true;
        }

        public async Task<bool> RequestMoreEvidenceAsync(int disputeId, int adminId, string note, DisputeRecipient targetUser)
        {
            var dispute = await GetDisputeWithContextOrThrowAsync(disputeId);
            var order = dispute.Order ?? throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);

            string targetName = targetUser switch
            {
                DisputeRecipient.Buyer => "Buyer",
                DisputeRecipient.Seller => "Seller",
                DisputeRecipient.Both => "Cả hai bên",
                _ => "Các bên"
            };

            // 1. Log action (This will be broadcasted to Chat via BroadcastLatestDisputeLogAsync or similar if we want it real-time)
            await LogActionAsync(disputeId, adminId, $"Admin yêu cầu {targetName} bổ sung bằng chứng", note);

            // 2. Identify target user IDs
            var targetIds = new List<int>();
            if (targetUser == DisputeRecipient.Buyer || targetUser == DisputeRecipient.Both)
                targetIds.Add(order.BuyerId);
            if (targetUser == DisputeRecipient.Seller || targetUser == DisputeRecipient.Both)
                targetIds.Add(order.SellerId);

            // 3. Send Notifications & Emails
            string title = $"[Admin] Yêu cầu bổ sung bằng chứng - Dispute #{disputeId}";
            string content = $"Admin đã yêu cầu {targetName} cung cấp thêm bằng chứng cho đơn hàng #{order.Id}. Ghi chú: {note}";
            
            await SendUserNotificationAsync(targetIds, title, content, sendEmail: true);
            await SendAdminActionEmailAsync(disputeId, targetIds, $"Yêu cầu bổ sung bằng chứng ({targetName})", note);

            // 4. Update Frontend Realtime (Chat and Status)
            await PushDisputeRealtimeAsync(disputeId, order);
            await BroadcastLatestDisputeLogAsync(disputeId);

            return true;
        }

        /// <summary>
        /// Admin duyá»‡t tranh cháº¥p â†’ Status = "AdminDecisionMade"
        /// Ä‘á»ƒ Buyer cĂ³ thá»ƒ chá»n cháº¥p nháº­n hoáº·c tiáº¿p tá»¥c.
        /// </summary>
        public async Task<bool> ApproveDisputeAsync(int disputeId, int adminId, string decision)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            dispute.Status = "AdminDecisionMade";
            dispute.AdminDecision = decision;
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, adminId, "Admin đã ra quyết định duyệt", decision);
            await FinalizeAdminActionAsync(disputeId, "Admin da ra quyet dinh", decision);
            return true;
        }

        public async Task<bool> RejectDisputeAsync(int disputeId, int adminId, string decision)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            dispute.Status = "Rejected";
            dispute.AdminDecision = decision;
            dispute.ResolvedAt = DateTime.Now;
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, adminId, "Admin Từ Chối Tranh Chấp", decision);
            await FinalizeAdminActionAsync(disputeId, "Admin tu choi tranh chap", decision);
            return true;
        }

        public async Task<bool> ReviewAppealAsync(int disputeId, int adminId)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            if (dispute.Status != "Appealed")
                throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);

            dispute.Status = "ReviewingAppeal";
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, adminId, "Admin Đang Xem Xét Kháng Cáo");
            await FinalizeAdminActionAsync(disputeId, "Admin xem xet khang cao", "Admin dang xem xet khang cao cua don hang nay.");
            return true;
        }

        public async Task<bool> ApproveAppealAsync(int disputeId, int adminId, string decision)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            dispute.Status = "Resolved";
            dispute.AdminDecision = decision;
            dispute.ResolvedAt = DateTime.Now;
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, adminId, "Admin Duyệt Kháng Cáo", decision);
            await FinalizeAdminActionAsync(disputeId, "Admin duyet khang cao", decision);
            return true;
        }

        public async Task<bool> RejectAppealAsync(int disputeId, int adminId, string decision)
        {
            var dispute = await GetDisputeOrThrowAsync(disputeId);

            dispute.Status = "Rejected";
            dispute.AdminDecision = decision;
            dispute.ResolvedAt = DateTime.Now;
            _context.Disputes.Update(dispute);
            await _context.SaveChangesAsync();

            await LogActionAsync(disputeId, adminId, "Admin Từ Chối Kháng Cáo", decision);
            await FinalizeAdminActionAsync(disputeId, "Admin tu choi khang cao", decision);
            return true;
        }

       
        public async Task<bool> HandleDisputeOrderActionAsync(int disputeId, int adminId, DisputeOrderAction action, string? note = null)
        {
            var dispute = await _context.Disputes
                .Include(d => d.Order)
                .FirstOrDefaultAsync(d => d.Id == disputeId);

            if (dispute == null) throw new AppException(Fail.DISPUTE_NOT_FOUND);

            var order = dispute.Order;
            if (order == null) throw new AppException(Fail.DISPUTE_ORDER_NOT_FOUND);

            var payment = await _context.Payments
                .Where(p => p.OrderId == order.Id)
                .OrderByDescending(p => p.PaidAt)
                .FirstOrDefaultAsync();

            switch (action)
            {
                case DisputeOrderAction.RejectBuyerRefund:
                    order.Status = (int)OrderStatus.Completed; // 6
                    _context.Orders.Update(order);
                    if (payment != null)
                    {
                        payment.Status = "Released";
                        _context.Payments.Update(payment);
                    }
                    await LogActionAsync(disputeId, adminId, "Admin Từ Chối Hoàn Tiền Buyer",
                        note ?? "Admin xác nhận người buyer sai — không hoàn tiền, tiền thuộc về seller.");
                    break;

                case DisputeOrderAction.ApproveBuyerRefund:
                    order.Status = (int)OrderStatus.Refunded; // 7
                    _context.Orders.Update(order);
                    if (payment != null)
                    {
                        payment.Status = "Refunded";
                        _context.Payments.Update(payment);
                    }
                    await LogActionAsync(disputeId, adminId, "Admin Hoàn Tiền Buyer",
                        note ?? "Admin xác nhận hoàn tiền cho buyer — seller không nhận được tiền.");
                    break;

                case DisputeOrderAction.CancelOrder:
                    if (order.Status == (int)OrderStatus.CanceledByAdmin)
                        throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);
                    order.Status = (int)OrderStatus.CanceledByAdmin; // 10
                    order.IsAdminIntervened = true;
                    _context.Orders.Update(order);
                    await LogActionAsync(disputeId, adminId, "Admin Hủy Đơn Hàng",
                        note ?? "Admin hủy đơn hàng.");
                    break;

                case DisputeOrderAction.ForceCompleteOrder:
                    if (order.Status == (int)OrderStatus.Completed)
                        throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);
                    order.Status = (int)OrderStatus.Completed; // 6
                    order.IsAdminIntervened = true;
                    _context.Orders.Update(order);
                    if (payment != null)
                    {
                        payment.Status = "Released";
                        _context.Payments.Update(payment);
                    }
                    await LogActionAsync(disputeId, adminId, "Admin Ép Hoàn Tất Đơn Hàng",
                        note ?? "Admin ép đơn hoàn tất — tracking đã giao thành công. Tiền giải phóng cho seller.");
                    break;

                case DisputeOrderAction.ReleaseSellerPayment:
                    if (payment == null)
                        throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);
                    payment.Status = "Released";
                    _context.Payments.Update(payment);
                    await LogActionAsync(disputeId, adminId, "Admin Giải Phóng Tiền Cho Seller",
                        note ?? "Admin giải phóng tiền cho seller — không thay đổi trạng thái đơn hàng.");
                    break;

                case DisputeOrderAction.ApplySellerPenalty:
                    var seller = await _context.Users.FindAsync(order.SellerId);
                    if (seller == null) throw new AppException(Fail.DISPUTE_SELLER_NOT_FOUND);
                    seller.isTracking = true;
                    _context.Users.Update(seller);
                    await LogActionAsync(disputeId, adminId, "Admin Pháº¡t Seller",
                        note ?? "Admin pháº¡t seller â€” tĂ i khoáº£n seller Ä‘ang bá»‹ theo dĂµi.");
                    break;

                case DisputeOrderAction.RemoveSellerPenalty:
                    var penalizedSeller = await _context.Users.FindAsync(order.SellerId);
                    if (penalizedSeller == null) throw new AppException(Fail.DISPUTE_SELLER_NOT_FOUND);
                    penalizedSeller.isTracking = false;
                    _context.Users.Update(penalizedSeller);
                    await LogActionAsync(disputeId, adminId, "Admin Phạt Seller",
                        note ?? "Admin phạt seller — tài khoản seller đang bị theo dõi.");
                    break;

                default:
                    throw new AppException(Fail.DISPUTE_ACTION_INVALID_STATE);
            }

            if (action == DisputeOrderAction.RejectBuyerRefund ||
                action == DisputeOrderAction.ApproveBuyerRefund ||
                action == DisputeOrderAction.CancelOrder ||
                action == DisputeOrderAction.ForceCompleteOrder ||
                action == DisputeOrderAction.ReleaseSellerPayment)
            {
                if (dispute.Status != "Resolved" && dispute.Status != "Cancelled" && dispute.Status != "Rejected")
                {
                    dispute.Status = "Resolved";
                    dispute.ResolvedAt = DateTime.Now;
                    dispute.AdminDecision = $"{action}" + (string.IsNullOrEmpty(note) ? "" : $" ({note})");
                    _context.Disputes.Update(dispute);
                }
            }

            await _context.SaveChangesAsync();
            await FinalizeAdminActionAsync(disputeId, "Admin xu ly don hang", note ?? $"Admin da thuc hien hanh dong {action} cho don hang nay.");
            return true;
        }
    }
}

