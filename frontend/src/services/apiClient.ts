import axios, { InternalAxiosRequestConfig } from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL as string || 'http://localhost:8000',
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('tt_access');
    const activeRole = localStorage.getItem('tt_active_role');
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (activeRole) {
      config.headers = config.headers ?? {};
      config.headers['X-Active-Role'] = activeRole;
    }
  }
  return config;
});

export default apiClient;
