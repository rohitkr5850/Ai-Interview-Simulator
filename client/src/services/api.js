import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let refreshPromise = null;
const isAuthAction = (url = '') => /\/auth\/(login|register|refresh|logout|logout-all|google(?:\/callback)?)\/?$/.test(url);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (error.response?.status !== 401 || !config || isAuthAction(config.url) || config._sessionRefreshAttempted) {
      return Promise.reject(error);
    }

    config._sessionRefreshAttempted = true;
    try {
      refreshPromise ||= api.post('/auth/refresh').finally(() => { refreshPromise = null; });
      await refreshPromise;
      return api.request(config);
    } catch (refreshError) {
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('interview-studio:session-expired'));
      return Promise.reject(refreshError);
    }
  }
);

export default api;
