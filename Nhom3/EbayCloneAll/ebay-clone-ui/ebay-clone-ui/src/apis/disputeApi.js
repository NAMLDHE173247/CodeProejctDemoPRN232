import requestApi from './apis';

// ─── USER / SELLER ─────────────────────────────────────────────────────────

/** GET  /dispute-seller  – lấy danh sách dispute của user hiện tại */
export const getMyDisputes = () =>
    requestApi('dispute-seller', 'GET');

/** GET  /dispute-seller/{id}  – chi tiết một dispute */
export const getDisputeDetail = (id) =>
    requestApi(`dispute-seller/${id}`, 'GET');

/** GET  /dispute-seller/{id}/logs  – logs của một dispute */
export const getDisputeLogs = (id) =>
    requestApi(`dispute-seller/${id}/logs`, 'GET');

/**
 * POST /dispute-seller/create  – tạo dispute mới
 * @param {{ orderId, reason, description, disputeType, productId? }} data
 */
export const createDispute = (data) =>
    requestApi('dispute-seller/create', 'POST', data);

/**
 * POST /dispute-seller/{id}/evidence  – upload evidence
 * @param {number} id
 * @param {{ fileUrl, fileType }} data
 */
export const addEvidence = (id, data) =>
    requestApi(`dispute-seller/${id}/evidence`, 'POST', data);

/** PUT /dispute-seller/{id}/cancel  – user/seller huỷ dispute */
export const cancelDispute = (id) =>
    requestApi(`dispute-seller/${id}/cancel`, 'PUT');

/**
 * PUT /dispute-seller/{id}/appeal  – kháng cáo dispute đã đóng
 * @param {number} id
 * @param {{ reason: string }} data
 */
export const appealDispute = (id, data) =>
    requestApi(`dispute-seller/${id}/appeal`, 'PUT', data);

/** POST /dispute-buyer-seller/{id}/buyer-contact */
export const contactSeller = (id, message) =>
    requestApi(`dispute-buyer-seller/${id}/buyer-contact`, 'POST', { message });

/** POST /dispute-buyer-seller/{id}/seller-contact */
export const contactBuyer = (id, message) =>
    requestApi(`dispute-buyer-seller/${id}/seller-contact`, 'POST', { message });

// ─── ADMIN ─────────────────────────────────────────────────────────────────
// Base prefix: api/dispute-admin  (DisputeAdminController – Authorize Roles="Admin")

/** GET  /dispute-admin  – lấy tất cả dispute (Admin) */
export const getAllDisputes = () =>
    requestApi('dispute-buyer-seller-admin', 'GET');

export const getAdminDisputeDetail = (id) =>
    requestApi(`dispute-buyer-seller-admin/${id}`, 'GET');

export const getAdminDisputeLogs = (id) =>
    requestApi(`dispute-buyer-seller-admin/${id}/logs`, 'GET');


/** PUT /dispute-admin/{id}/take  – Admin nhận xử lý dispute */
export const takeDispute = (id) =>
    requestApi(`dispute-buyer-seller-admin/${id}/take`, 'PUT');

/**
 * PUT /dispute-buyer-seller-admin/{id}/request-evidence – admin yêu cầu thêm bằng chứng
 * @param {number} id
 * @param {{ decision: string, targetUser: number }} data
 */
export const requestMoreEvidence = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/request-evidence`, 'PUT', data);

/**
 * PUT /dispute-admin/{id}/approve  – Admin duyệt dispute
 * @param {number} id
 * @param {{ decision: string }} data
 */
export const approveDispute = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/approve`, 'PUT', data);

/**
 * PUT /dispute-admin/{id}/reject  – Admin từ chối dispute
 * @param {number} id
 * @param {{ decision: string }} data
 */
export const rejectDispute = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/reject`, 'PUT', data);

/** PUT /dispute-admin/{id}/review-appeal  – Admin bắt đầu review kháng cáo */
export const reviewAppeal = (id) =>
    requestApi(`dispute-buyer-seller-admin/${id}/review-appeal`, 'PUT');

/**
 * PUT /dispute-admin/{id}/approve-appeal  – Admin duyệt kháng cáo
 * @param {number} id
 * @param {{ decision: string }} data
 */
export const approveAppeal = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/approve-appeal`, 'PUT', data);

/**
 * PUT /dispute-admin/{id}/reject-appeal  – Admin từ chối kháng cáo
 * @param {number} id
 * @param {{ decision: string }} data
 */
export const rejectAppeal = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/reject-appeal`, 'PUT', data);

/**
 * POST /dispute-admin/{id}/handle-order-action  – Admin xử lý hành động đơn hàng
 * action values: 1=RejectBuyerRefund, 2=ApproveBuyerRefund, 3=CancelOrder,
 *                4=ForceCompleteOrder, 5=ReleaseSellerPayment,
 *                6=ApplySellerPenalty, 7=RemoveSellerPenalty
 * @param {number} id
 * @param {{ action: number, note?: string }} data
 */
export const handleOrderAction = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/handle-order-action`, 'POST', data);
