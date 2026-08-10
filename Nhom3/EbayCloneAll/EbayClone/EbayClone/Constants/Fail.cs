using System.Net;

namespace EbayClone.Constants
{
    public class Fail
    {
        public HttpStatusCode HttpStatusCode;
        public int Code;
        public string Message;
        private Fail(HttpStatusCode httpStatusCode ,int code,string msg)
        {
            this.HttpStatusCode = httpStatusCode;
            this.Code = code;
            this.Message = msg;
        }
        public static readonly Fail WRONG_ACCOUNT = new(HttpStatusCode.NotFound,401, "Username or password is not correct");
        public static readonly Fail EXPIRE_TOKEN = new(HttpStatusCode.Unauthorized,402, "AccessToken is not valid");
        public static readonly Fail INVALID_REFRESH_TOKEN = new(HttpStatusCode.Unauthorized,402, "RefreshToken is not valid");
        public static readonly Fail FAIL_GET_PRODUCTS = new(HttpStatusCode.InternalServerError,404, "Can not access data");
        public static readonly Fail FAIL_GET_PRODUCT = new(HttpStatusCode.InternalServerError, 405, "Can not find out by ID");
        public static readonly Fail MIN_PRICE_GREATER_MAX_VALUE = new(HttpStatusCode.InternalServerError, 406, "Max price must be greater than min price");
        public static readonly Fail FAIL_GET_ORDERS = new(HttpStatusCode.InternalServerError, 404, "Can not access data");
        public static readonly Fail FAIL_GET_ORDER = new(HttpStatusCode.InternalServerError, 405, "Can not find out by ID");
        public static readonly Fail FROM_DATE_AFTER_TO_DATE = new(HttpStatusCode.InternalServerError, 406, "From date must be before than To date");
        public static readonly Fail PRICE_LESS_THAN_0 = new(HttpStatusCode.InternalServerError, 400, "Can't less than 0");
        public static readonly Fail INVALID_QUALITY = new(HttpStatusCode.InternalServerError, 400, "Invalid quality");
        public static readonly Fail FAIL_GET_ITEM = new(HttpStatusCode.InternalServerError, 405, "Item not found in cart");
        public static readonly Fail NOT_ENOUGH_STOCK = new(HttpStatusCode.InternalServerError, 409, "Stock not enough");
        public static readonly Fail ORDER_NOT_FOUND_FOR_USER = new(HttpStatusCode.NotFound, 450, "Order not found or you don't have permission");
        public static readonly Fail ORDER_ALREADY_COMPLETED = new(HttpStatusCode.BadRequest, 451, "Order is already completed");
        public static readonly Fail ORDER_NOT_IN_SHIPPING_STATUS = new(HttpStatusCode.BadRequest, 452, "Order must be in Shipping status to confirm receipt");
        public static readonly Fail DISPUTE_ALREADY_EXISTS = new(HttpStatusCode.BadRequest, 453, "A dispute already exists for this order");
        public static readonly Fail DISPUTE_INVALID_ORDER_STATUS = new(HttpStatusCode.BadRequest, 454, "Order must be in Shipping or Completed status to raise a dispute");
        public static readonly Fail FAIL_BAN = new(HttpStatusCode.BadRequest, 455, "Failed ban");
        public static readonly Fail FAIL_UNBAN = new(HttpStatusCode.BadRequest, 456, "Failed unban");
        public static readonly Fail FAIL_PUT_USER = new(HttpStatusCode.BadRequest, 457, "Failed load users");
        public static readonly Fail NOT_GET_CART = new(HttpStatusCode.InternalServerError, 405, "Don't have cart");
        public static readonly Fail FAIL_CREATED_PAYMENT = new(HttpStatusCode.InternalServerError, 405, "Don't create payment");

        // AUCTION FAIL CODES
        public static readonly Fail AUCTION_NOT_FOUND = new(HttpStatusCode.NotFound, 460, "Auction not found");
        public static readonly Fail AUCTION_NOT_ACTIVE = new(HttpStatusCode.BadRequest, 461, "Auction is not active");
        public static readonly Fail BID_TOO_LOW = new(HttpStatusCode.BadRequest, 462, "Bid amount must be equal or greater than current price + step price");
        public static readonly Fail AUCTION_ENDED = new(HttpStatusCode.BadRequest, 463, "Auction has already ended");
        public static readonly Fail CONCURRENCY_CONFLICT = new(HttpStatusCode.Conflict, 464, "The auction price was updated by another user. Please refresh and try again.");

        // DISPUTE FAIL CODES
        public static readonly Fail DISPUTE_NOT_FOUND = new(HttpStatusCode.NotFound, 470, "Dispute not found");
        public static readonly Fail DISPUTE_ALREADY_RESOLVED = new(HttpStatusCode.BadRequest, 471, "Dispute is already resolved");
        public static readonly Fail DISPUTE_ORDER_NOT_FOUND = new(HttpStatusCode.NotFound, 472, "Order linked to dispute not found");
        public static readonly Fail DISPUTE_ACTION_INVALID_STATE = new(HttpStatusCode.BadRequest, 473, "Dispute or Order is not in a valid state for this action");
        public static readonly Fail DISPUTE_SELLER_NOT_FOUND = new(HttpStatusCode.NotFound, 474, "Seller linked to this order not found");

        // DISPUTE BUYER-SELLER FAIL CODES
        public static readonly Fail DISPUTE_NOT_ALLOWED = new(HttpStatusCode.Forbidden, 475, "Bạn không có quyền thực hiện hành động này trên tranh chấp này");
        public static readonly Fail DISPUTE_WRONG_TYPE = new(HttpStatusCode.BadRequest, 476, "Loại tranh chấp không hợp lệ cho hành động này");
        public static readonly Fail DISPUTE_SELLER_DEADLINE_NOT_PASSED = new(HttpStatusCode.BadRequest, 477, "Chưa đến hạn Seller phải phản hồi, không thể leo thang");
        public static readonly Fail DISPUTE_RETURN_STILL_OPEN = new(HttpStatusCode.BadRequest, 478, "Chưa hết 15 ngày để Buyer trả hàng");
        public static readonly Fail DISPUTE_ALREADY_ESCALATED = new(HttpStatusCode.BadRequest, 479, "Tranh chấp đã được leo thang lên Admin rồi");

        public static readonly Fail RESTRICTED_SELLER = new(HttpStatusCode.BadRequest, 479, "Tài khoản bị hạn chế: Bạn chỉ được đăng tối đa 10 sản phẩm.");

        // REPORT FAIL CODES
        public static readonly Fail CANNOT_REPORT_OWN_PRODUCT = new(HttpStatusCode.BadRequest, 480, "Bạn không thể báo cáo sản phẩm của chính mình.");
        public static readonly Fail REPORT_ALREADY_PENDING = new(HttpStatusCode.BadRequest, 481, "Bạn đã gửi báo cáo cho sản phẩm này và đang chờ xử lý.");
    }
}
