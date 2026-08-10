import axios from 'axios';
import { BASE_URL } from '../constants/apiEndpoints';

const getHeaders = () => {
    const token = localStorage.getItem('accessToken');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
};

export const safetyApi = {
    getAlerts: async (onlyUnread = false) => {
        const response = await axios.get(`${BASE_URL}/seller-safety/alerts?onlyUnread=${onlyUnread}`, {
            headers: getHeaders(),
        });
        return response.data;
    },
    markAlertRead: async (alertId) => {
        const response = await axios.post(`${BASE_URL}/seller-safety/alerts/${alertId}/read`, {}, {
            headers: getHeaders(),
        });
        return response.data;
    },
    getCases: async () => {
        const response = await axios.get(`${BASE_URL}/seller-safety/cases`, {
            headers: getHeaders(),
        });
        return response.data;
    },
    initiateAppeal: async (caseId, appealText) => {
        const response = await axios.post(`${BASE_URL}/seller-safety/cases/${caseId}/initiate-appeal`, { appealText }, {
            headers: getHeaders(),
        });
        return response.data;
    },
    submitResponse: async (caseId, responseJson) => {
        const response = await axios.post(`${BASE_URL}/seller-safety/cases/${caseId}/submit-response`, { responseJson }, {
            headers: getHeaders(),
        });
        return response.data;
    },
};
