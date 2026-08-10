import requestApi from "./apis";

export const getGMV = (start, period) => 
    requestApi(`statistic/gmv?start=${start}&period=${period}`, 'GET');

export const getTakeRate = (start, period) => 
    requestApi(`statistic/take-rate?start=${start}&period=${period}`, 'GET');

export const getRepeatPurchaseRate = (start, period) => 
    requestApi(`statistic/repeat-purchase-rate?start=${start}&period=${period}`, 'GET');

export const getActiveBuyersVsSellers = (start, period) => 
    requestApi(`statistic/active-buyers-vs-sellers?start=${start}&period=${period}`, 'GET');

export const getSellerRetentionRate = (start) => 
    requestApi(`statistic/retention-rate?start=${start}`, 'GET');

export const getAverageItemsPerSeller = (start, period) => 
    requestApi(`statistic/average-items-per-seller?start=${start}&period=${period}`, 'GET');

export const getODR = (start, period) => 
    requestApi(`statistic/odr?start=${start}&period=${period}`, 'GET');

export const getDisputeRate = (start, period) => 
    requestApi(`statistic/dispute-rate?start=${start}&period=${period}`, 'GET');

export const getAOV = (start, period) => 
    requestApi(`statistic/aov?start=${start}&period=${period}`, 'GET');

export const getRevenueAnalytics = (startDate, endDate) => 
    requestApi(`analytics/revenue?startDate=${startDate}&endDate=${endDate}`, 'GET');

export const getUserActionsAnalytics = (startDate, endDate) => 
    requestApi(`analytics/user-actions?startDate=${startDate}&endDate=${endDate}`, 'GET');

export const getUserDistAnalytics = () => 
    requestApi('analytics/user-distribution', 'GET');

export const getApiRequestsAnalytics = (date) => 
    requestApi(`analytics/api-requests?date=${date}`, 'GET');

export const getReportsAnalytics = (startDate, endDate) => 
    requestApi(`analytics/reports?startDate=${startDate}&endDate=${endDate}`, 'GET');

export const getOrderRateAnalytics = (startDate, endDate) => 
    requestApi(`analytics/order-rate?startDate=${startDate}&endDate=${endDate}`, 'GET');

export const getRegistrationsAnalytics = (startDate, endDate) => 
    requestApi(`analytics/registrations?startDate=${startDate}&endDate=${endDate}`, 'GET');

export const getRetentionAnalytics = (startDate, endDate) => 
    requestApi(`analytics/retention?startDate=${startDate}&endDate=${endDate}`, 'GET');
