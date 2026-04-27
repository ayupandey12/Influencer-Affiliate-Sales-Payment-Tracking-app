import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
};

// Influencer API
export const influencerAPI = {
  getAll: () => api.get('/influencers'),
  getById: (id) => api.get(`/influencers/${id}`),
  update: (id, data) => api.put(`/influencers/${id}`, data),
  getAnalytics: (id, params) => api.get(`/influencers/${id}/analytics`, { params }),
  trackClick: (data) => api.post('/influencers/track/click', data),
  regenerateCode: () => api.post('/influencers/regenerate-code'),
};

// Sales API
export const salesAPI = {
  getAll: (params) => api.get('/sales', { params }),
  getById: (id) => api.get(`/sales/${id}`),
  create: (data) => api.post('/sales', data),
  updateStatus: (id, status) => api.put(`/sales/${id}/status`, { status }),
  getSummary: () => api.get('/sales/summary/overview'),
};

// Payment API
export const paymentAPI = {
  getAll: (params) => api.get('/payments', { params }),
  getPending: (influencerId) => api.get(`/payments/pending/${influencerId}`),
  create: (data) => api.post('/payments', data),
  approve: (id) => api.put(`/payments/${id}/approve`),
  markPaid: (id, data) => api.put(`/payments/${id}/mark-paid`, data),
  reject: (id, data) => api.put(`/payments/${id}/reject`, data),
  getSummary: () => api.get('/payments/summary'),
  export: () => api.get('/payments/export', { responseType: 'blob' }),
};

// Analytics API
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getPrediction: (params) => api.get('/analytics/prediction', { params }),
  getInsights: (influencerId) => api.get(`/analytics/insights/${influencerId}`),
  getFraudDetection: (params) => api.get('/analytics/fraud-detection', { params }),
};

export default api;