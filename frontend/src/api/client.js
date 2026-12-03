const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('storerate_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('storerate_token', token);
  } else {
    localStorage.removeItem('storerate_token');
  }
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      search.set(key, String(val).trim());
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const authToken = token ?? getStoredToken();
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.message || 'Something went wrong. Please try again.');
    err.status = response.status;
    err.errors = data.errors || {};
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  signup: (payload) => request('/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  getMe: () => request('/auth/me'),
  updatePassword: (payload) => request('/auth/password', { method: 'PATCH', body: payload }),

  // Admin
  getAdminDashboard: () => request('/admin/dashboard'),
  getAdminUsers: (params) => request(`/admin/users${buildQuery(params)}`),
  getAdminUserDetails: (id) => request(`/admin/users/${id}`),
  createAdminUser: (payload) => request('/admin/users', { method: 'POST', body: payload }),
  getAdminStores: (params) => request(`/admin/stores${buildQuery(params)}`),
  createAdminStore: (payload) => request('/admin/stores', { method: 'POST', body: payload }),

  // Normal User Stores & Ratings
  getStores: (params) => request(`/stores${buildQuery(params)}`),
  submitRating: (storeId, rating) =>
    request(`/stores/${storeId}/ratings`, { method: 'POST', body: { rating } }),
  updateRating: (storeId, rating) =>
    request(`/stores/${storeId}/ratings`, { method: 'PUT', body: { rating } }),

  // Store Owner
  getOwnerDashboard: (params) => request(`/owner/dashboard${buildQuery(params)}`),
};
