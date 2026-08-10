using EbayClone.dto.DisputeManagement.response;
using EbayClone.Model;
using System.Collections.Generic;
using System.Linq;

namespace EbayClone.Mapper
{
    public class DisputeMapper
    {
        public static DisputeResponse ToResponse(Dispute dispute)
        {
            if (dispute == null) return null;

            return new DisputeResponse
            {
                DisputeId = dispute.Id,
                OrderId = dispute.OrderId,
                Status = dispute.Status,
                Reason = dispute.Reason,
                Description = dispute.Description,
                EvidenceImages = new List<string>(), // We will map this from DisputeEvidence separately if needed
                CreateAt = dispute.CreateAt,
                OrderStatus = "", 
                OrderTotal = 0
            };
        }

        public static EbayClone.dto.Dispute.Response.DisputeDetailDto ToDetailDto(Dispute dispute, IEnumerable<DisputeEvidence> evidences)
        {
            if (dispute == null) return null;

            return new EbayClone.dto.Dispute.Response.DisputeDetailDto
            {
                Id = dispute.Id,
                OrderId = dispute.OrderId,
                RaisedById = dispute.RaisedById,
                RaisedByName = dispute.RaisedBy?.Name,
                Reason = dispute.Reason,
                Description = dispute.Description,
                Status = dispute.Status,
                ProductId = dispute.ProductId,
                DisputeType = dispute.DisputeType,
                AdminDecision = dispute.AdminDecision,
                ResolvedAt = dispute.ResolvedAt,
                CreateAt = dispute.CreateAt,
                BuyerChoice = dispute.BuyerChoice,
                SellerTrackingInfo = dispute.SellerTrackingInfo,
                SellerResponseDeadline = dispute.SellerResponseDeadline,
                ReturnDeadline = dispute.ReturnDeadline,
                EscalatedToAdmin = dispute.EscalatedToAdmin,
                BuyerEscalationChoice = dispute.BuyerEscalationChoice,
                Evidences = evidences?.Select(ToEvidenceDto).ToList() ?? new List<EbayClone.dto.Dispute.Response.DisputeEvidenceDto>()
            };
        }

        public static EbayClone.dto.Dispute.Response.DisputeEvidenceDto ToEvidenceDto(DisputeEvidence evidence)
        {
            if (evidence == null) return null;

            return new EbayClone.dto.Dispute.Response.DisputeEvidenceDto
            {
                Id = evidence?.Id ?? 0,
                FileUrl = evidence?.FileUrl,
                FileType = evidence?.FileType,
                UploadedAt = evidence?.UploadedAt ?? System.DateTime.Now,
                UploadedById = evidence?.UploadedById ?? 0,
                UploadedByName = evidence?.UploadedBy?.Name ?? "Unknown User"
            };
        }

        public static EbayClone.dto.Dispute.Response.DisputeLogDto ToLogDto(DisputeLogs log)
        {
            if (log == null) return null;

            return new EbayClone.dto.Dispute.Response.DisputeLogDto
            {
                Id = log?.Id ?? 0,
                Action = log?.Action,
                PerformedById = log?.PerformedById ?? 0,
                PerformedByName = log?.PerformedBy?.Name ?? "Unknown User",
                Note = log?.Note,
                DisputeId = log?.DisputeId ?? 0,
                CreatedAt = log?.CreatedAt ?? System.DateTime.Now
            };
        }
        public static AdminDisputeListResponse ToAdminListResponse(Dispute dispute)
        {
            if (dispute == null) return null;

            return new AdminDisputeListResponse
            {
                DisputeId = dispute?.Id ?? 0,
                OrderId = dispute?.OrderId ?? 0,
                SellerName = dispute?.Order?.Seller?.Name ?? "Unknown Seller",
                OrderAmount = dispute?.Order?.Total ?? 0,
                IssueType = dispute?.DisputeType ?? "Unknown",
                CaseStatus = dispute?.Status ?? "Unknown",
                Description = dispute?.Description ?? "",
                CreatedAt = dispute?.CreateAt ?? System.DateTime.Now
            };
        }
        public static List<AdminDisputeListResponse> ToAdminListResponse(List<Dispute> disputes)
    => disputes?.Select(ToAdminListResponse).ToList() ?? new List<AdminDisputeListResponse>();
    }
}
