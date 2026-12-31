import api from './api.js';

export const resumeService = {
  list: async () => (await api.get('/resumes')).data,
  create: async (resume) => (await api.post('/resumes', resume)).data,
  remove: async (resumeId) => api.delete(`/resumes/${resumeId}`),
};
