import requestApi from "./apis";
import { API_ENDPOINTS } from "../constants/apiEndpoints";

// [HttpPost("create")] -> Tạo sản phẩm mới
export const createProduct = (payload) => {
    return requestApi(API_ENDPOINTS.PRODUCTS.CREATE, "POST", payload);
};

// [HttpGet("{id}")] -> Lấy thông tin chi tiết sản phẩm
export const getProductDetail = (productId) => {
    return requestApi(API_ENDPOINTS.PRODUCTS.DETAIL(productId), "GET");
};

// [HttpGet("home")] -> Lấy danh sách sản phẩm
export const getProducts = (params) => {
    return requestApi(API_ENDPOINTS.PRODUCTS.LIST, "GET", null, { params });
};
