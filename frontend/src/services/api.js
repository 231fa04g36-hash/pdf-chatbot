import axios from 'axios';
import { showErrorToast } from '../utils/toast';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to format backend responses consistently according to guidelines
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const status = error.response?.status;
    let message = 'An unexpected error occurred';

    if (status === 401) {
      message = 'Your session has expired. Redirecting to login...';
      showErrorToast(message);
      // Wait a moment so user can read the toast before redirect
      setTimeout(() => {
        window.location.href = '/';
      }, 1500);
    } else if (status === 403) {
      message = 'Access denied. Redirecting to app...';
      showErrorToast(message);
      setTimeout(() => {
        window.location.href = '/app';
      }, 1500);
    } else if (status === 500) {
      message = 'A generic server error occurred. Please try again later.';
      showErrorToast(message);
    } else {
      // General error status fallback
      message =
        error.response?.data?.message || error.message || 'An unexpected network error occurred.';
      showErrorToast(message);
    }

    const errorResponse = {
      success: false,
      message,
      data: error.response?.data?.data || null,
    };
    return Promise.reject(errorResponse);
  }
);

export default api;
