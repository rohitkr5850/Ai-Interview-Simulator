import api from './api.js';

export const interviewService = {
  startInterview: async (config) => {
    const response = await api.post('/interviews/start', config);
    return response.data;
  },

  submitAnswer: async (sessionId, answer, timeSpent, isVoiceAnswer, codingSubmission = null, submissionId, questionNumber, diagram = null, communicationMetrics = null) => {
    const response = await api.post(`/interviews/${sessionId}/answer`, {
      answer,
      timeSpent,
      isVoiceAnswer,
      submissionId,
      ...(codingSubmission || {}),
      ...(diagram ? { diagram } : {}),
      ...(communicationMetrics ? { communicationMetrics } : {}),
    });
    if (response.data.processing) {
      for (let attempt = 0; attempt < 50; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
        const latest = await api.get(`/interviews/${sessionId}`);
        if (latest.data.session?.status === 'completed') {
          return { success: true, completed: true, session: { id: sessionId, status: 'completed', score: latest.data.session.score, feedback: latest.data.session.aiFeedback } };
        }
        if (Number(latest.data.session?.currentQuestionNumber) > Number(questionNumber)) {
          return { success: true, completed: false, session: latest.data.session };
        }
      }
      throw new Error('Your answer is still being processed. Please wait a moment and try again.');
    }
    return response.data;
  },

  revealCodingHint: async (sessionId) => {
    const response = await api.post(`/interviews/${sessionId}/hint`);
    return response.data;
  },

  getInterviewSession: async (sessionId) => {
    const response = await api.get(`/interviews/${sessionId}`);
    return response.data;
  },

  getInterviewHistory: async ({ cursor, limit = 30, status = 'all', search = '' } = {}) => {
    const response = await api.get('/interviews', { params: { cursor, limit, status, search: search.trim() } });
    return response.data;
  },

  getAnalytics: async () => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const response = await api.get('/interviews/analytics/overview', { params: { timeZone } });
    return response.data;
  },
};

