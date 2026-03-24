import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_BASE_URL = 'http://127.0.0.1:8001';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  console.log(`[Axios Request] ${config.method?.toUpperCase()} ${config.url}`);
  if (typeof window !== 'undefined') {
    const state = useAuthStore.getState();
    let token = state.token;
    
    if (!token) {
      token = localStorage.getItem('token');
    }
    
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => {
    console.log(`[Axios Success] ${response.config.method?.toUpperCase()} ${response.config.url}`, response.status);
    return response;
  },
  (error) => {
    console.error('[Axios Error]', error.message, error.config?.url);
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        const logout = useAuthStore.getState().logout;
        logout();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
