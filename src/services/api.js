import axios from 'axios';

function normalizeApiBaseUrl(rawValue) {
  let cleaned = String(rawValue || '').trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '');
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned) && !cleaned.startsWith('/')) {
    cleaned = `https://${cleaned}`;
  }
  return cleaned;
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractErrorMessage(err, fallback = 'An unexpected error occurred. Please try again.') {
  return (
    err?.response?.data?.message ||
    (err?.code === 'ECONNABORTED' ? 'Request timed out. Please check your connection.' : null) ||
    err?.message ||
    fallback
  );
}

// ---------------- EVENT API ----------------
export const eventApi = {
  getStatus: () => apiClient.get('/events/status').then((r) => r.data.data),
  getPublicLeaderboard: () => apiClient.get('/events/leaderboard').then((r) => r.data.data),
  control: (token, action) =>
    apiClient
      .post('/events/control', { action }, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data),
  updateConfig: (token, payload) =>
    apiClient
      .patch('/events/config', payload, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data),
};

// ---------------- PARTICIPANT API ----------------
export const participantApi = {
  register: (payload) => apiClient.post('/participants/register', payload).then((r) => r.data),
  restore: (payload) => apiClient.post('/participants/restore', payload).then((r) => r.data),
  me: (token) =>
    apiClient
      .get('/participants/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  startLevel: (token, level) =>
    apiClient
      .post('/participants/start-level', { level }, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data),
  getLevelQuestions: (token, level) =>
    apiClient
      .get(`/questions/level/${level}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  saveDraft: (token, level, answers) =>
    apiClient
      .post(
        '/submissions/draft',
        { level, answers },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((r) => r.data),
  submitLevel: (token, level, answers, autoSubmitted = false) =>
    apiClient
      .post(
        '/submissions/submit',
        { level, answers, autoSubmitted },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((r) => r.data),
  getMySubmissions: (token) =>
    apiClient
      .get('/submissions/mine', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  logViolation: (token, payload) =>
    apiClient
      .post('/violations', payload, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data),
};

// ---------------- ADMIN API ----------------
export const adminApi = {
  getSetupStatus: () => apiClient.get('/admin/setup-status').then((r) => r.data.data),
  bootstrap: (payload) => apiClient.post('/admin/bootstrap', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/admin/login', payload).then((r) => r.data),
  me: (token) =>
    apiClient
      .get('/admin/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  overview: (token) =>
    apiClient
      .get('/admin/overview', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  listParticipants: (token, params = {}) =>
    apiClient
      .get('/admin/participants', { params, headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  getParticipantDetail: (token, participantId) =>
    apiClient
      .get(`/admin/participants/${encodeURIComponent(participantId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((r) => r.data.data),
  listQuestions: (token, params = {}) =>
    apiClient
      .get('/questions', { params, headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  createQuestion: (token, payload) =>
    apiClient
      .post('/questions', payload, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data),
  updateQuestion: (token, questionId, payload) =>
    apiClient
      .put(`/questions/${encodeURIComponent(questionId)}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((r) => r.data),
  deleteQuestion: (token, questionId) =>
    apiClient
      .delete(`/questions/${encodeURIComponent(questionId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((r) => r.data),
  listSubmissions: (token, params = {}) =>
    apiClient
      .get('/submissions', { params, headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  evaluateSubmission: (token, participantId, level, questionEvaluations) =>
    apiClient
      .post(
        `/submissions/${encodeURIComponent(participantId)}/${level}/evaluate`,
        { questionEvaluations },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((r) => r.data),
  listViolations: (token, params = {}) =>
    apiClient
      .get('/violations', { params, headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  getLeaderboard: (token) =>
    apiClient
      .get('/admin/leaderboard', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.data.data),
  downloadCsv: async (token, type) => {
    const response = await apiClient.get(`/admin/export/${encodeURIComponent(type)}`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.setAttribute('download', `ai-or-human-${type}-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
