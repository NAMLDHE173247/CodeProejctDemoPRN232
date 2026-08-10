import axios from "axios";
import { BASE_URL } from "../constants/apiEndpoints";

export default function requestApi(
  endpoint,
  method,
  body,
  options = {}
) {
  const headers = options.headers || {
    Accept: 'application/json',
  };

  const instance = axios.create({
    baseURL: BASE_URL,
    headers,
  });


  /* ================= REQUEST ================= */
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  const refreshClient = axios.create({
    baseURL: BASE_URL,
  });

  /* ================= RESPONSE ================= */
  instance.interceptors.response.use(
    (response) => {
      if (response.data?.data?.accessToken && response.data?.data?.refreshToken) {
        const { accessToken, refreshToken } = response.data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
      }
      return response;
    },
    async (error) => {
      const originConfig = error.config;

      if (originConfig._retry) {
        return Promise.reject(error);
      }

      if (error.response?.status === 401 || error.response?.status === 402) {
        try {
          originConfig._retry = true;

          const result = await refreshClient.post(
            '/auth/refresh',
            { refreshToken: localStorage.getItem('refreshToken') }
          );

          const { accessToken, refreshToken } = result.data.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);

          originConfig.headers['Authorization'] = `Bearer ${accessToken}`;
          return instance(originConfig);
        } catch (err) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          
          // Không tự động đá ra trang login nếu đang ở các trang public
          const publicPaths = ['/', '/cart', '/login', '/register'];
          if (!publicPaths.includes(window.location.pathname) && !window.location.pathname.startsWith('/products/')) {
            window.location.href = '/login';
          }
          return Promise.reject(err);
        }
      }

      return Promise.reject(error);
    }
  );

  /* ================= REQUEST ================= */
  return instance.request({
    method,
    url: `/${endpoint}`, // 🔥 QUAN TRỌNG
    data: body,
    ...options, // Spread params, responseType, etc.
    headers:
      body instanceof FormData
        ? undefined
        : { 'Content-Type': 'application/json', ...options.headers },
  });
}
