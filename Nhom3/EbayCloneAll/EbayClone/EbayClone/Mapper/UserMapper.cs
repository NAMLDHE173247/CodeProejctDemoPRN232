using System.Collections.Generic;
using System.Linq;
using EbayClone.dto.UserManagement.Response;
using EbayClone.dto.Store.Response;
using EbayClone.Model;

namespace EbayClone.Mapper
{
    public static class UserMapper
    {
        public static SellerResponse ToSellerResponse(User user, SellerPerformanceDto metrics = null)
        {
            if (user == null) return null;
            metrics ??= new SellerPerformanceDto();

            return new SellerResponse
            {
                Id = user.Id,
                SellerName = user.Name,
                Email = user.Email,
                AvatarUrl = user.AvatarUrl,
                Status = user.Status,
                PhoneNumber = user.PhoneNumber,
                DefectRate = metrics.DefectRate,
                LateRate = metrics.LateRate,
                UnresolvedRate = metrics.UnresolvedRate,
                Responses = user.Stores?.Select(s => {
                    var storeMetric = metrics.StoreMetrics?.FirstOrDefault(sm => sm.StoreId == s.Id);
                    return new StoreResponse
                    {
                        Id = s.Id,
                        Name = s.Name,
                        AvatarUrl = s.AvatarUrl,
                        BackgroundUrl = s.BackGroundUrl,
                        isOfficial = s.isOfficial.ToString(),
                        Revenue = s.Revenue,
                        IsTopRated = s.IsTopRated,
                        IsAboveStandard = s.IsAboveStandard,
                        CreatedAt = s.CreatedAt,
                        DefectRate = storeMetric?.DefectRate ?? 0,
                        LateRate = storeMetric?.LateRate ?? 0,
                        UnresolvedRate = storeMetric?.UnresolvedRate ?? 0,
                        ItemsSold = storeMetric?.ItemsSold ?? 0,
                        ActiveDisputes = storeMetric?.ActiveDisputes ?? 0
                    };
                }).ToList() ?? new List<StoreResponse>()
            };
        }
    }
}
