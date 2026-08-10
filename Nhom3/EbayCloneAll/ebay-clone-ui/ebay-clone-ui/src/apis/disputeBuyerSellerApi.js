import requestApi from './apis';

// ─── BUYER / SELLER actions ─────────────────────────────────────────────────

/** POST /dispute-buyer-seller/create - Buyer tạo dispute mới */
export const createDisputeBuyerSeller = (data) =>
    requestApi('dispute-buyer-seller/create', 'POST', data);

/** GET /dispute-buyer-seller - Danh sách dispute của tôi (buyer hoặc seller) */
export const getMyDisputesBuyerSeller = () =>
    requestApi('dispute-buyer-seller', 'GET');

/** GET /dispute-buyer-seller/{id} - Chi tiết một dispute */
export const getDisputeBuyerSellerDetail = (id) =>
    requestApi(`dispute-buyer-seller/${id}`, 'GET');

/** GET /dispute-buyer-seller/{id}/logs - Logs của một dispute (dùng làm chat) */
export const getDisputeLogs = (id) =>
    requestApi(`dispute-buyer-seller/${id}/logs`, 'GET');

/** PUT /dispute-buyer-seller/{id}/buyer-respond
 *  @param {number} id
 *  @param {{ choice: number }} data - 1=ContinueWaiting, 2=RequestRefund
 */
export const buyerRespond = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/buyer-respond`, 'PUT', data);

/** PUT /dispute-buyer-seller/{id}/escalate - Buyer leo thang lên Admin */
export const escalateToAdmin = (id) =>
    requestApi(`dispute-buyer-seller/${id}/escalate`, 'PUT');

/** PUT /dispute-buyer-seller/{id}/choose-escalation
 *  @param {number} id
 *  @param {{ choice: number, note?: string }} data - 1=AcceptResolution, 2=ContinueDispute
 */
export const buyerChooseEscalation = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/choose-escalation`, 'PUT', data);

/** PUT /dispute-buyer-seller/{id}/seller-tracking
 *  @param {number} id
 *  @param {{ trackingInfo: string, note?: string }} data
 */
export const sellerProvideTracking = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/seller-tracking`, 'PUT', data);

/** PUT /dispute-buyer-seller/{id}/seller-replacement
 *  @param {number} id
 *  @param {{ decision?: string }} data
 */
export const sellerSendReplacement = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/seller-replacement`, 'PUT', data);

/** POST /dispute-buyer-seller/{id}/seller-contact
 *  @param {number} id
 *  @param {{ message: string }} data
 */
export const sellerContactBuyer = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/seller-contact`, 'POST', data);

/** POST /dispute-buyer-seller/{id}/buyer-contact
 *  @param {number} id
 *  @param {{ message: string }} data
 */
export const buyerContactSeller = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/buyer-contact`, 'POST', data);

/** POST /dispute-buyer-seller/upload-image
 *  @param {FormData} formData
 */
export const uploadDisputeImage = (formData) =>
    requestApi(`dispute-buyer-seller/upload-image`, 'POST', formData, 'multipart/form-data');

/** PUT /dispute-buyer-seller/{id}/seller-refund-response
 *  @param {number} id
 *  @param {{ acceptRefund, hasShippingProof, partialDeductionAmount?, reason? }} data
 */
export const sellerRefundResponse = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/seller-refund-response`, 'PUT', data);

/** PUT /dispute-buyer-seller/{id}/close-return - Đóng case trả hàng sau 15 ngày */
export const closeReturnRequest = (id) =>
    requestApi(`dispute-buyer-seller/${id}/close-return`, 'PUT');

/** POST /dispute-buyer-seller/{id}/evidence
 *  @param {number} id
 *  @param {{ fileUrl: string, fileType: string }} data
 */
export const addEvidenceBuyerSeller = (id, data) =>
    requestApi(`dispute-buyer-seller/${id}/evidence`, 'POST', data);

/** PUT /dispute-buyer-seller/{id}/cancel - Hủy dispute */
export const cancelDisputeBuyerSeller = (id) =>
    requestApi(`dispute-buyer-seller/${id}/cancel`, 'PUT');

// ─── ADMIN actions ─────────────────────────────────────────────────────────

/** GET /dispute-buyer-seller-admin - Tất cả dispute (Admin) */
export const getAllDisputesBuyerSeller = () =>
    requestApi('dispute-buyer-seller-admin', 'GET');

/** PUT /dispute-buyer-seller-admin/{id}/take */
export const takeDisputeBuyerSeller = (id) =>
    requestApi(`dispute-buyer-seller-admin/${id}/take`, 'PUT');

/** PUT /dispute-buyer-seller-admin/{id}/approve */
export const approveDisputeBuyerSeller = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/approve`, 'PUT', data);

/** PUT /dispute-buyer-seller-admin/{id}/reject */
export const rejectDisputeBuyerSeller = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/reject`, 'PUT', data);

/** PUT /dispute-buyer-seller-admin/{id}/request-evidence */
export const requestMoreEvidenceBuyerSeller = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/request-evidence`, 'PUT', data);

/** PUT /dispute-buyer-seller-admin/{id}/review-appeal */
export const reviewAppealBuyerSeller = (id) =>
    requestApi(`dispute-buyer-seller-admin/${id}/review-appeal`, 'PUT');

/** PUT /dispute-buyer-seller-admin/{id}/approve-appeal */
export const approveAppealBuyerSeller = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/approve-appeal`, 'PUT', data);

/** PUT /dispute-buyer-seller-admin/{id}/reject-appeal */
export const rejectAppealBuyerSeller = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/reject-appeal`, 'PUT', data);

/** POST /dispute-buyer-seller-admin/{id}/handle-order-action */
export const handleOrderActionBuyerSeller = (id, data) =>
    requestApi(`dispute-buyer-seller-admin/${id}/handle-order-action`, 'POST', data);
