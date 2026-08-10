using EbayClone.Constants;
using EbayClone.CustomException;
using EbayClone.dto.DisputeManagement.request;
using EbayClone.dto.DisputeManagement.response;
using EbayClone.Mapper;
using EbayClone.Model;
using EbayClone.Queue;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading.Tasks;

using EbayClone.Enums;

namespace EbayClone.Services.Imp
{
    public class DisputeService : IDisputeService
    {
        private readonly SQLServerDBContext _dbContext;
        private readonly NotificationChannelQueue _notificationQueue;

        public DisputeService(SQLServerDBContext dbContext, NotificationChannelQueue notificationQueue)
        {
            _dbContext = dbContext;
            _notificationQueue = notificationQueue;
        }

        public async Task<DisputeResponse> CreateDispute(CreateDisputeRequest request, int userId)
        {
            // 1. Check order and permission
            var order = await _dbContext.Orders
                .Where(o => o.Id == request.OrderId && o.BuyerId == userId)
                .FirstOrDefaultAsync();

            if (order == null)
            {
                throw new AppException(Fail.ORDER_NOT_FOUND_FOR_USER);
            }

            // 2. Check if dispute already exists
            var existingDispute = await _dbContext.Disputes
                .AnyAsync(d => d.OrderId == request.OrderId);
            
            if (existingDispute)
            {
                throw new AppException(Fail.DISPUTE_ALREADY_EXISTS);
            }

            // 3. Check order status (Only Shipped or Deliveried can be disputed)
            if (order.Status != (int)OrderStatus.Shipped && order.Status != (int)OrderStatus.Deliveried)
            {
                throw new AppException(Fail.DISPUTE_INVALID_ORDER_STATUS);
            }

            // 4. Create Dispute
            var dispute = new Dispute
            {
                OrderId = request.OrderId,
                RaisedById = userId,
                Reason = request.Reason,
                Description = request.Description,
                Status = "Pending",
                DisputeType = "Order", // Assuming default as order based since request only has Reason, Description, OrderId
                CreateAt = DateTime.Now
            };

            // 5. Update Order Status to Disputed (Status = 15)
            order.Status = (int)OrderStatus.Disputed;

            _dbContext.Disputes.Add(dispute);
            // order status is already updated and tracked by EF Core
            
            await _dbContext.SaveChangesAsync();

            // Insert Evidences if any
            if (request.EvidenceImages != null && request.EvidenceImages.Any())
            {
                var evidences = request.EvidenceImages.Select(url => new DisputeEvidence
                {
                    DisputeId = dispute.Id,
                    FileUrl = url,
                    UploadedById = userId,
                    UploadedAt = DateTime.Now
                }).ToList();

                _dbContext.DisputeEvidences.AddRange(evidences);
                await _dbContext.SaveChangesAsync();
            }

            // 6. Map and return
            var response = DisputeMapper.ToResponse(dispute);
            response.OrderStatus = "Disputed";
            response.OrderTotal = order.Total;
            response.EvidenceImages = request.EvidenceImages ?? new System.Collections.Generic.List<string>();

            return response;
        }

        public async Task<List<Dispute>> GetDisputeListAsync()
        {
            var query = _dbContext.Disputes
                .Include(d => d.Order)
                    .ThenInclude(o => o.Seller)
                .AsQueryable();
            return await query.ToListAsync();
        }

        public async Task<bool> RefundDisputeAsync(int disputeId, AdminResolveDisputeRequest request)
        {
            var dispute = await _dbContext.Disputes.Include(d => d.Order).FirstOrDefaultAsync(d => d.Id == disputeId);
            if (dispute == null) return false;

            dispute.Order.Status = (int)OrderStatus.Refunded; // 7
            dispute.Status = "Resolved";
            dispute.AdminDecision = $"Refund: {request.AdminNote}";
            dispute.ResolvedAt = DateTime.Now;

            await _dbContext.SaveChangesAsync();

            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { dispute.Order.BuyerId },
                Title = NotificationTemplates.DisputeRefundedTitle,
                Content = NotificationTemplates.FormatMessage(NotificationTemplates.DisputeRefundedContent, dispute.OrderId, request.AdminNote),
                SendEmail = true
            });

            return true;
        }

        public async Task<bool> ReleaseDisputeAsync(int disputeId, AdminResolveDisputeRequest request)
        {
            var dispute = await _dbContext.Disputes.Include(d => d.Order).FirstOrDefaultAsync(d => d.Id == disputeId);
            if (dispute == null) return false;

            dispute.Order.Status = (int)OrderStatus.Completed; // 6
            dispute.Status = "Resolved";
            dispute.AdminDecision = $"Funds Released: {request.AdminNote}";
            dispute.ResolvedAt = DateTime.Now;

            await _dbContext.SaveChangesAsync();

            await _notificationQueue.QueueNotificationAsync(new EbayClone.dto.common.NotificationMessage
            {
                TargetUserIds = new System.Collections.Generic.List<int> { dispute.Order.SellerId },
                Title = NotificationTemplates.DisputeReleasedTitle,
                Content = NotificationTemplates.FormatMessage(NotificationTemplates.DisputeReleasedContent, dispute.OrderId, request.AdminNote),
                SendEmail = true
            });

            return true;
        }

        public async Task<bool> EscalateDisputeAsync(int disputeId)
        {
            var dispute = await _dbContext.Disputes.FindAsync(disputeId);
            if (dispute == null) return false;

            dispute.Status = "Escalated";
            await _dbContext.SaveChangesAsync();
            return true;
        }
    }
}
