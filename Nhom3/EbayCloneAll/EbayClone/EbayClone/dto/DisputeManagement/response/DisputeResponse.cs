using System;
using System.Collections.Generic;

namespace EbayClone.dto.DisputeManagement.response
{
    public class DisputeResponse
    {
        public int DisputeId { get; set; }
        public int OrderId { get; set; }
        public string Status { get; set; } // "Pending", "Processing", "Resolved"
        public string Reason { get; set; }
        public string Description { get; set; }
        public List<string> EvidenceImages { get; set; }
        public DateTime CreateAt { get; set; }
        
        // Có thể đính kèm thông tin ngắn gọn của đơn hàng bị khiếu nại
        public string OrderStatus { get; set; }
        public decimal OrderTotal { get; set; }
    }
}
