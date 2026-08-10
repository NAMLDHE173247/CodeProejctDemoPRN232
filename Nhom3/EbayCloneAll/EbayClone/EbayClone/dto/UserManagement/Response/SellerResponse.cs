using EbayClone.dto.Store.Response;

namespace EbayClone.dto.UserManagement.Response
{
    public class SellerResponse
    {
        public int Id { get; set; }
        public string SellerName { get; set; }
        public string Email { get; set; }
        public string AvatarUrl { get; set; }
        public List<StoreResponse> Responses { get; set; }
        public double DefectRate { get; set; }
        public double LateRate { get; set; }
        public double UnresolvedRate { get; set; }
        public int Status { get; set; }
        public string? PhoneNumber { get; set; }
    }
}
