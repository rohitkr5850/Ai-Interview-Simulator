import api from './api.js';

export const authService = {
  register: async (userData) => (await api.post('/auth/register', userData)).data,
  login: async (email, password) => (await api.post('/auth/login', { email, password })).data,
  getMe: async () => (await api.get('/auth/me')).data,
  updateProfile: async (profileData) => (await api.put('/auth/profile', profileData)).data,
  logout: async () => api.post('/auth/logout').catch(() => undefined),
  logoutAll: async () => api.post('/auth/logout-all'),
  clearLegacyCredentials: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
};
