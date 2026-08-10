// ============================================================
// 🔧 CHỈ CẦN ĐỔI DÒNG NÀY KHI CHUYỂN MÔI TRƯỜNG
// ============================================================
 export const BASE_SERVER_URL = "http://localhost:5001";  // Local dev
// export const BASE_SERVER_URL = "http://10.0.0.13";          // K8s LB

// ── Derived URLs ─────────────────────────────────────────────
// export const BASE_URL = `/api`; // Use relative for proxy
export const BASE_URL = `${BASE_SERVER_URL}/api`;

// ── SignalR Hubs ─────────────────────────────────────────────
// export const HUB_DISPUTE    = `/hubs/dispute`;
export const HUB_DISPUTE = `${BASE_SERVER_URL}/hubs/dispute`;
// export const HUB_NOTIFICATION = `/hubs/notification`;
export const HUB_NOTIFICATION = `${BASE_SERVER_URL}/hubs/notification`;
// export const HUB_REPORT     = `/hubs/report`;
export const HUB_REPORT = `${BASE_SERVER_URL}/hubs/report`;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "auth/login",
    REGISTER: "auth/register",
    REFRESH: "auth/refresh",
    FORGOT_PASSWORD: "auth/forgot-password",
    RESET_PASSWORD: "auth/reset-password",
    VERIFY_OTP: "auth/verify-otp",
  },
  PRODUCTS: {
    LIST: "products/home",
    DETAIL: (id) => `products/${id}`,
    CREATE: "products/create",
    UPDATE: (id) => `products/update/${id}`,
  },
  NOTIFICATIONS: {
    LIST: "notifications",
    READ: (id) => `notifications/${id}/read`,
  },
  AUCTIONS: {
    ADMIN_LIST: "admin/auctions",
    DETAIL: (id) => `auctions/${id}`,
  },
  SELLER_SAFETY: {
    ALERTS: "seller-safety/alerts",
    MARK_READ: (id) => `seller-safety/alerts/${id}/read`,
    CASES: "seller-safety/cases",
    INITIATE_APPEAL: (id) => `seller-safety/cases/${id}/initiate-appeal`,
    SUBMIT_RESPONSE: (id) => `seller-safety/cases/${id}/submit-response`,
  },
  // Add more endpoints here as needed
};
