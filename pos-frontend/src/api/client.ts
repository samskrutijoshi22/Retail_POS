import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// ── Create axios instance ──────────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach JWT ───────────────────────────────────────
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('pos_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle errors globally ──────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; errors?: { field: string; message: string }[] }>) => {
    const status  = error.response?.status;
    const message = error.response?.data?.message || 'Something went wrong';

    if (status === 401) {
      // Token expired — clear and redirect
      localStorage.removeItem('pos_token');
      localStorage.removeItem('pos_user');
      // Avoid redirect loop on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    if (status === 403) {
      toast.error('You do not have permission to perform this action.');
      return Promise.reject(error);
    }

    if (status === 422 || status === 400) {
      const fieldErrors = error.response?.data?.errors;
      if (fieldErrors?.length) {
        fieldErrors.forEach((e) => toast.error(`${e.field}: ${e.message}`));
      } else {
        toast.error(message);
      }
      return Promise.reject(error);
    }

    if (status && status >= 500) {
      toast.error('Server error. Please try again.');
    }

    return Promise.reject(error);
  }
);

export default api;