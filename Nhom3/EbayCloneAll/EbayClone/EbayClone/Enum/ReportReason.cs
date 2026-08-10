namespace EbayClone.Enum
{
    public enum ReportReason
    {
        // Nội dung vi phạm
        InappropriateContent = 1,     // Nội dung phản cảm, không phù hợp
        ProhibitedItem = 2,           // Hàng cấm (vũ khí, chất cấm,...)
        IntellectualPropertyViolation = 3, // Vi phạm bản quyền / thương hiệu

        // Gian lận / lừa đảo
        FraudOrScam = 4,              // Lừa đảo
        FakeProduct = 5,              // Hàng giả / hàng nhái
        MisleadingInformation = 6,    // Mô tả sai sự thật

        // Vấn đề về sản phẩm
        WrongCategory = 7,            // Sai danh mục
        DuplicateListing = 8,         // Spam / đăng trùng
        PriceManipulation = 9,        // Giá bất thường / thao túng giá

        // Vấn đề seller
        SellerViolation = 10,         // Seller vi phạm chính sách

        // Khác
        Other = 99                    // Lý do khác
    }
}
