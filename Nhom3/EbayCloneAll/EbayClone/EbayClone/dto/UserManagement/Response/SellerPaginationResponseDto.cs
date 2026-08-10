using EbayClone.dto;

namespace EbayClone.dto.UserManagement.Response
{
    public class SellerPaginationResponseDto : Pagination<SellerResponse>
    {
        public int TotalSellers { get; set; }
        public int ActiveSellers { get; set; }
        public int BannedSellers { get; set; }
        public int RestrictedSellers { get; set; }
        public int SuspendedSellers { get; set; }
    }
}
