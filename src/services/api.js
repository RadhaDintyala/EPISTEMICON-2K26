import axios from 'axios';

function resolveApiBaseUrl(rawValue) {
  let cleaned = String(rawValue || '').trim();
  cleaned = cleaned.replace(/^VITE_API_BASE_URL\s*=\s*/i, '').trim();
  cleaned = cleaned.replace(/^['"]|['"]$/g, '').trim();
  cleaned = cleaned.replace(/^(https?):\/+/i, '$1://');
  cleaned = cleaned.replace(/\/+$/, '').replace(/\/api$/i, '');

  if (!cleaned) {
    return { baseUrl: '', configError: null };
  }

  if (!/^https?:\/\//i.test(cleaned) && !cleaned.startsWith('/')) {
    cleaned = `https://${cleaned}`;
  }

  if (!cleaned.startsWith('/')) {
    try {
      const parsed = new URL(cleaned);
      cleaned = parsed.origin + parsed.pathname.replace(/\/+$/, '');
    } catch {
      return {
        baseUrl: '',
        configError:
          'API base URL is misconfigured. Set VITE_API_BASE_URL to your backend URL (e.g. https://your-api.onrender.com) and redeploy.',
      };
    }
  }

  return { baseUrl: cleaned, configError: null };
}

const { baseUrl: API_BASE_URL, configError: API_CONFIG_ERROR } = resolveApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL
);

if (API_CONFIG_ERROR) {
  console.error('[API Configuration Error]', API_CONFIG_ERROR);
}

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (API_CONFIG_ERROR) {
    return Promise.reject(new Error(API_CONFIG_ERROR));
  }
  return config;
});

export function extractErrorMessage(err, fallback = 'An unexpected error occurred. Please try again.') {
  const rawMessage =
    err?.response?.data?.message ||
    (err?.code === 'ECONNABORTED' ? 'Request timed out. Please check your connection.' : null) ||
    err?.message;

  if (typeof rawMessage === 'string' && /failed to construct 'url'|invalid url/i.test(rawMessage)) {
    return 'API base URL is misconfigured. Set VITE_API_BASE_URL to your backend URL and redeploy.';
  }

  return rawMessage || fallback;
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
  terminateOnViolation: (token, payload) =>
    apiClient
      .post('/submissions/terminate-violation', payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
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
