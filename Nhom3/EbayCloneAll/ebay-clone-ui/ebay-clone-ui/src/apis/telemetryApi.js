import requestApi from './apis';

export const getApiRequestDailyStats = (params) => {
    return requestApi('request-telemetry/daily-stats', 'GET', null, { params });
};

export const getApiEndpointRanking = (params) => {
    return requestApi('request-telemetry/endpoint-ranking', 'GET', null, { params });
};
