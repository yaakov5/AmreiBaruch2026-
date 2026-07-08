import { supabase } from './supabase';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

async function authHeaders(extra) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return { ...extra, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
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

async function json(method, url, body) {
  const headers = await authHeaders({ 'Content-Type': 'application/json' });
  return fetch(BASE_URL + url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).then(handle);
}

export const api = {
  get: async (url) => fetch(BASE_URL + url, { headers: await authHeaders() }).then(handle),
  post: (url, body) => json('POST', url, body),
  put: (url, body) => json('PUT', url, body),
  del: async (url) => fetch(BASE_URL + url, { method: 'DELETE', headers: await authHeaders() }).then(handle),
  postForm: async (url, formData) =>
    fetch(BASE_URL + url, { method: 'POST', headers: await authHeaders(), body: formData }).then(handle),
  putForm: async (url, formData) =>
    fetch(BASE_URL + url, { method: 'PUT', headers: await authHeaders(), body: formData }).then(handle),

  // Auth
  checkAuth: () => api.get('/api/auth/check'),

  // People
  getPeople: () => api.get('/api/people'),
  createPerson: (data) => api.post('/api/people', data),
  bulkImportPeople: (people) => api.post('/api/people/bulk', { people }),
  updatePerson: (id, data) => api.put(`/api/people/${id}`, data),
  deletePerson: (id) => api.del(`/api/people/${id}`),

  // Allowed users (admin only)
  getAllowedUsers: () => api.get('/api/allowed-users'),
  addAllowedUser: (data) => api.post('/api/allowed-users', data),
  updateAllowedUser: (id, data) => api.put(`/api/allowed-users/${id}`, data),
  deleteAllowedUser: (id) => api.del(`/api/allowed-users/${id}`),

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
  addExpensePayment: (expenseId, data) => api.post(`/api/expenses/${expenseId}/payments`, data),
  deleteExpensePayment: (paymentId) => api.del(`/api/expenses/payments/${paymentId}`),

  // Hebcal
  getHebcalInfo: (date) => api.get(`/api/hebcal/info${qs({ date })}`),
  getHebcalWeeks: (count) => api.get(`/api/hebcal/weeks${qs({ count })}`),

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
