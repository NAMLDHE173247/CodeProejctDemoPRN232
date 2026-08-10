using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace EbayClone.dto.DisputeManagement.request
{
    public class CreateDisputeRequest
    {
        [Required]
        public int OrderId { get; set; }

        [Required]
        [MaxLength(200)]
        public string Reason { get; set; } // Ví dụ: "Hàng bị vỡ", "Sai mẫu mã", "Chưa nhận được hàng"

        [Required]
        [MaxLength(1000)]
        public string Description { get; set; } // Chi tiết lỗi

        // Danh sách URL ảnh bằng chứng (đã được upload lên server từ trước)
        public List<string> EvidenceImages { get; set; } = new();
    }
}
