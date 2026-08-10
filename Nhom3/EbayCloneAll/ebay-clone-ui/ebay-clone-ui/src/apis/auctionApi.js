import requestApi from "./apis";

// [HttpPost] -> Tạo phiên đấu giá mớ
export const createAuction = (payload) => {
  return requestApi(`auctions`, "POST", payload);
};

// [HttpGet("{id}")] -> Lấy đấu giá theo Product ID
export const getAuctionDetail = (productId) => {
  return requestApi(`auctions/${productId}`, "GET");
};

// [HttpPost("{id}/bid")] -> Đặt bid theo Product ID
export const placeBid = (productId, payload) => {
  return requestApi(`auctions/${productId}/bid`, "POST", payload);
};

// [HttpGet("{id}/top-bidders")] -> Lấy danh sách người bid theo Product ID
export const getTopBidders = (productId) => {
  return requestApi(`auctions/${productId}/top-bidders`, "GET");
};