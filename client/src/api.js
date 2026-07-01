const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const PASSWORD_KEY = 'app_password';

export function getStoredPassword() {
  return localStorage.getItem(PASSWORD_KEY) || '';
}

export function setStoredPassword(password) {
  localStorage.setItem(PASSWORD_KEY, password);
}

export function clearStoredPassword() {
  localStorage.removeItem(PASSWORD_KEY);
}

function authHeaders(extra) {
  return { ...extra, 'x-app-password': getStoredPassword() };
}

async function handle(res) {
  if (!res.ok) {
    let message = `שגיאה (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

function json(method, url, body) {
  return fetch(BASE_URL + url, {
    method,
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).then(handle);
}

export const api = {
  get: (url) => fetch(BASE_URL + url, { headers: authHeaders() }).then(handle),
  post: (url, body) => json('POST', url, body),
  put: (url, body) => json('PUT', url, body),
  del: (url) => fetch(BASE_URL + url, { method: 'DELETE', headers: authHeaders() }).then(handle),
  postForm: (url, formData) =>
    fetch(BASE_URL + url, { method: 'POST', headers: authHeaders(), body: formData }).then(handle),
  putForm: (url, formData) =>
    fetch(BASE_URL + url, { method: 'PUT', headers: authHeaders(), body: formData }).then(handle),

  // Auth
  checkAuth: () => api.get('/api/auth/check'),

  // People
  getPeople: () => api.get('/api/people'),
  createPerson: (data) => api.post('/api/people', data),
  updatePerson: (id, data) => api.put(`/api/people/${id}`, data),
  deletePerson: (id) => api.del(`/api/people/${id}`),

  // Categories
  getCategories: () => api.get('/api/categories'),
  createCategory: (data) => api.post('/api/categories', data),
  updateCategory: (id, data) => api.put(`/api/categories/${id}`, data),
  deleteCategory: (id) => api.del(`/api/categories/${id}`),

  // Income
  getIncome: (params) => api.get(`/api/income${qs(params)}`),
  createIncome: (data) => api.post('/api/income', data),
  updateIncome: (id, data) => api.put(`/api/income/${id}`, data),
  deleteIncome: (id) => api.del(`/api/income/${id}`),
  addPayment: (incomeId, data) => api.post(`/api/income/${incomeId}/payments`, data),
  updatePayment: (paymentId, data) => api.put(`/api/income/payments/${paymentId}`, data),
  deletePayment: (paymentId) => api.del(`/api/income/payments/${paymentId}`),

  // Expenses
  getExpenses: (params) => api.get(`/api/expenses${qs(params)}`),
  createExpense: (formData) => api.postForm('/api/expenses', formData),
  updateExpense: (id, formData) => api.putForm(`/api/expenses/${id}`, formData),
  deleteExpense: (id) => api.del(`/api/expenses/${id}`),

  // Hebcal
  getHebcalInfo: (date) => api.get(`/api/hebcal/info${qs({ date })}`),

  // Reports
  getPersonReport: (personId, params) => api.get(`/api/reports/person/${personId}${qs(params)}`),
  getWeeklyReport: (params) => api.get(`/api/reports/weekly${qs(params)}`),
  getChecklist: (params) => api.get(`/api/reports/checklist${qs(params)}`),
};

function qs(params) {
  if (!params) return '';
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (!entries.length) return '';
  return '?' + new URLSearchParams(entries).toString();
}
