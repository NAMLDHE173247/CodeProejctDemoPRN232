using Microsoft.AspNetCore.Identity.Data;

namespace EbayClone.Constants
{
    public class Success
    {
        public string Status = "SUCCESS";
        public int Code;
        private Success(int code) {
            this.Code = code;
        }
        public static readonly Success LOGIN = new(201);
        public static readonly Success REFRESH_TOKEN = new(202);
        public static readonly Success INVOKE_TOKEN = new(203);
        public static readonly Success GET_LOW_REPUTATION_PRODUCTS = new(204);
        public static readonly Success GET_PRODUCT = new(205);
        public static readonly Success GET_PRODUCTS = new(206);
        public static readonly Success GET_CATEGORIES = new(207);
        public static readonly Success ORDER_CONFIRMED = new(208);
        public static readonly Success GET_ORDERS_AWAITING_CONFIRMATION = new(209);
        public static readonly Success GET_ORDER_CONFIRM_DETAIL = new(210);
        public static readonly Success DISPUTE_CREATED = new(211);
        public static readonly Success BAN = new(212);
        public static readonly Success UNBAN = new(213);
        public static readonly Success USERS = new(214);
        public static readonly Success GET_CART = new(200);
        public static readonly Success ADD_TO_CART = new(201);
        public static readonly Success UPDATE_CART = new(200);
        public static readonly Success DELETE_CART = new(204);
        public static readonly Success CREATED_ORDER = new(201);
        public static readonly Success PAY_SUCCESS = new(204);

        // AUCTION SUCCESS CODES
        public static readonly Success CREATE_AUCTION_SUCCESS = new(215);
        public static readonly Success PLACE_BID_SUCCESS = new(216);
        public static readonly Success GET_AUCTION_SUCCESS = new(217);
        public static readonly Success GET_TOP_BIDDERS_SUCCESS = new(218);

        public static readonly Success GET_DISPUTES = new(219);
        public static readonly Success DISPUTE_REFUNDED = new(220);
        public static readonly Success DISPUTE_RELEASED = new(221);
        public static readonly Success DISPUTE_ESCALATED = new(222);
        public static readonly Success GET_GMV_SUCCESS = new(219);
        public static readonly Success GET_TAKE_RATE_SUCCESS = new(220);
        public static readonly Success GET_REPEAT_PURCHASE_RATE_SUCCESS = new(221);
        public static readonly Success GET_ACTIVE_BUYERS_VS_SELLERS_SUCCESS = new(222);
        public static readonly Success GET_SELLER_RETENTION_RATE_SUCCESS = new(223);
        public static readonly Success GET_AVERAGE_ITEMS_PER_SELLER_SUCCESS = new(224);
        public static readonly Success GET_ODR_SUCCESS = new(225);
        public static readonly Success GET_DISPUTE_RATE_SUCCESS = new(226);
        public static readonly Success GET_AOV_SUCCESS = new(227);
        public static readonly Success DISPUTE_ORDER_ACTION_EXECUTED = new(228);

        // DISPUTE BUYER-SELLER SUCCESS CODES
        public static readonly Success BUYER_RESPONDED = new(229);
        public static readonly Success SELLER_TRACKING_PROVIDED = new(230);
        public static readonly Success SELLER_REFUND_RESPONDED = new(231);
        public static readonly Success DISPUTE_ESCALATED_TO_ADMIN = new(232);
        public static readonly Success DISPUTE_RETURN_CLOSED = new(233);
        public static readonly Success BUYER_ESCALATION_CHOSEN = new(234);
        public static readonly Success SELLER_REPLACEMENT_SENT = new(235);

       
    }
}
