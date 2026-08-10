import requestApi from './apis';

/**
 * Feedback API Service
 * Handles all API calls related to platform feedback
 */

/**
 * Create a new feedback
 * @param {Object} data - Feedback data
 * @param {string} data.userId - User ID
 * @param {number} data.rating - Rating (1-5)
 * @param {string} data.comment - Feedback comment
 * @returns {Promise} API response
 */
export const createFeedback = (data) => {
  return requestApi('feedback/platform', 'POST', data);
};

/**
 * Get feedback list with pagination and optional filtering
 * @param {Object} params - Query parameters
 * @param {number} params.page - Page number (default: 1)
 * @param {number} params.pageSize - Items per page (default: 10)
 * @param {number} params.rating - Optional rating filter (1-5)
 * @returns {Promise} API response with feedback list
 */
export const getFeedbackList = (params = {}) => {
  const { page = 1, pageSize = 10, rating, topic } = params;

  let queryString = `feedback/platform?page=${page}&pageSize=${pageSize}`;

  if (rating !== undefined && rating !== null && rating !== '') {
    queryString += `&rating=${rating}`;
  }

  if (topic !== undefined && topic !== null && topic !== '') {
    queryString += `&topic=${topic}`;
  }

  return requestApi(queryString, 'GET');
};

/**
 * Get feedback statistics
 * @returns {Promise} API response with stats
 */
export const getFeedbackStats = () => {
  return requestApi('feedback/platform/stats', 'GET');
};
