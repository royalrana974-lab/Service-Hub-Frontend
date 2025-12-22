import axios from 'axios';
import { LIVE_URL } from './config';
import { store } from './store/store';
import { clearToken } from './store/slices/authSlice';
import { clearUser } from './store/slices/userSlice';

export const api = axios.create({
  baseURL: LIVE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    // Get token from Redux store or localStorage (for backward compatibility)
    const state = store.getState();
    const token = state.auth.token || localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Log request for debugging
    console.log(`[API Request] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Flag to prevent multiple redirects
let isRedirecting = false;

// Add response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isRedirecting) {
      isRedirecting = true;
      
      // Clear token and user from Redux store
      store.dispatch(clearToken());
      store.dispatch(clearUser());
      
      // Also clear localStorage for backward compatibility
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      if (typeof window !== 'undefined') {
        // Set flag to prevent login page from redirecting back
        sessionStorage.setItem('auth_redirect', 'true');
        
        // Check current path to determine redirect
        const currentPath = window.location.pathname;
        // Only redirect if not already on login/register page
        if (!currentPath.includes('/login') && !currentPath.includes('/register')) {
          if (currentPath.startsWith('/provider')) {
            window.location.href = '/provider/register';
          } else {
            window.location.href = '/login';
          }
        }
      }
    }
    return Promise.reject(error);
  }
);
