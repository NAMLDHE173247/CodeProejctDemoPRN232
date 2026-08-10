namespace EbayClone.Enums
{
    public enum OrderStatus
    {
        PendingPayment = 1,
        AwaitingConfirm = 2,
        GoodPreparation = 3,
        Shipped = 4,
        Deliveried = 5,
        Completed = 6,
        Refunded = 7,  // trả tiền cho người mua
        CanceledByBuyer = 8,
        CanceledBySeller = 9,
        CanceledByAdmin = 10,
        ReturnRequested = 11, // Khách vừa bấm Yêu cầu trả hàng, chờ Shop duyệt
        ReturnRejected = 12, // Shop từ chối yêu cầu trả hàng
        Returning = 13, // đang trả hàng cho người bán
        Returned = 14, // đã trả hàng cho người bán
        Disputed = 15,
    }
}
