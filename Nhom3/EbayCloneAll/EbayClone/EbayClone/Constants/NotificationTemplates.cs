namespace EbayClone.Constants
{
    public static class NotificationTemplates
    {
        public const string DisputeRefundedTitle = "Đơn khiếu nại đã được giải quyết: Hoàn tiền";
        public const string DisputeRefundedContent = "Admin đã quyết định hoàn tiền cho đơn hàng #{0}. Lý do: {1}";

        public const string DisputeReleasedTitle = "Đơn khiếu nại đã được giải quyết: Giải phóng tiền";
        public const string DisputeReleasedContent = "Admin đã gỡ giam tiền cho đơn hàng #{0}. Lý do: {1}";
        
        public const string DisputeEscalatedTitle = "Đơn khiếu nại đã được báo cáo lên Cấp cao hơn";
        public const string DisputeEscalatedContent = "Đơn hàng #{0} đang được Admin xử lý ở mức độ cao hơn.";


        public const string SystemWarningSellerTitle = "Cảnh báo hệ thống: Đơn hàng quá hạn";
        public const string SystemWarningSellerContent = "Đơn hàng #{0} đã quá 7 ngày chưa được cập nhật mã vận đơn. Vui lòng cập nhật ngay để tránh bị hệ thống xử lý.";

        public const string SystemAutoDisputeCreatedTitle = "Hệ thống: Tự động mở Disputed";
        public const string SystemAutoDisputeCreatedContent = "Đơn hàng #{0} đã tự động bị đánh dấu là Disputed vì quá hạn vận chuyển mà không có phản hồi từ Seller.";

        // --- Đặt Hàng & Xác Nhận ---
        public const string OrderPlacedBuyerTitle = "Đặt hàng thành công!";
        public const string OrderPlacedBuyerContent = "Đơn hàng #{0} của bạn đã được tạo thành công với tổng giá trị {1:N0} VND. Vui lòng chờ Seller xác nhận.";

        public const string OrderPlacedSellerTitle = "Bạn có đơn hàng mới!";
        public const string OrderPlacedSellerContent = "Khách hàng vừa đặt đơn hàng #{0} với tổng giá trị {1:N0} VND. Hãy xử lý sớm nhé!";

        public const string OrderConfirmedTitle = "Đơn hàng đã được xác nhận";
        public const string OrderConfirmedContent = "Đơn hàng #{0} đã được xác nhận giao hàng thành công. Cảm ơn bạn đã mua hàng tại EbayClone!";

        public const string LoginSuccessTitle = "Welcome to EBay";
        public const string LoginSuccessContent = "Chào mừng bạn đến với EBay";

        public static string FormatMessage(string template, params object[] args)
        {
            return string.Format(template, args);
        }
    }
}
