/**
 * Cliente API centralizado para TalentTrack.
 * 
 * === CONCEPTOS APLICADOS ===
 * - Semana 3: Protocolo HTTP/HTTPS
 * - Semana 7: Autenticación JWT con refresh automático
 * - Semana 11: Clean Code (manejo de errores, documentación)
 */
import axios, { InternalAxiosRequestConfig, AxiosError, AxiosInstance } from 'axios';

// [CLEAN CODE] URL base desde variable de entorno. Detecta dinámicamente el host para soporte en red.
const rawApiUrl = import.meta.env.VITE_API_URL as string | undefined;
let API_URL = rawApiUrl && rawApiUrl.length > 0 ? rawApiUrl : 'http://127.0.0.1:8000';

if (typeof window !== 'undefined' && (!rawApiUrl || rawApiUrl.includes('127.0.0.1') || rawApiUrl.includes('localhost'))) {
  // Si estamos en red (usando una IP), intentamos conectar al backend en esa misma IP
  const currentHostname = window.location.hostname;
  if (currentHostname !== 'localhost' && currentHostname !== '127.0.0.1') {
    API_URL = `http://${currentHostname}:8000`;
  }
}

// Log para depuración: mostrar la URL que usa el cliente API en el navegador
if (typeof window !== 'undefined') {
  // eslint-disable-next-line no-console
  console.log('VITE_API_URL =', API_URL);
}

const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000, // [PERFORMANCE] Timeout de 30 segundos
});

/**
 * [SEMANA 7] Interceptor de request - Agrega token JWT
 */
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

/**
 * [SEMANA 7] Interceptor de response - Manejo de errores y refresh token
 * 
 * Si recibe 401, intenta refrescar el token automáticamente.
 * Esto mejora la UX al no cerrar sesión abruptamente.
 */
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (callback: (token: string) => void) => {
  refreshSubscribers.push(callback);
};

const onTokenRefreshed = (token: string) => {
  refreshSubscribers.forEach(callback => callback(token));
  refreshSubscribers = [];
};

apiClient.interceptors.response.use(
  // Response exitosa - retornar sin modificar
  (response) => response,
  
  // Error - manejar 401 para refresh token
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    
    // Si es 401 y no es un retry, intentar refrescar token
    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = localStorage.getItem('tt_refresh');
      
      // Si no hay refresh token o es el endpoint de login, rechazar
      if (!refreshToken || originalRequest.url?.includes('/auth/login')) {
        return Promise.reject(error);
      }
      
      // Si ya estamos refrescando, esperar
      if (isRefreshing) {
        return new Promise((resolve) => {
          subscribeTokenRefresh((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(apiClient(originalRequest));
          });
        });
      }
      
      originalRequest._retry = true;
      isRefreshing = true;
      
      try {
        // Intentar refrescar el token
        const response = await axios.post(`${API_URL}/api/auth/refresh/`, {
          refresh: refreshToken
        });
        
        const newAccessToken = response.data.access;
        localStorage.setItem('tt_access', newAccessToken);
        
        // Notificar a las peticiones en espera
        onTokenRefreshed(newAccessToken);
        
        // Reintentar la petición original
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
        
      } catch (refreshError) {
        // Si falla el refresh, limpiar tokens y redirigir a login
        localStorage.removeItem('tt_access');
        localStorage.removeItem('tt_refresh');
        localStorage.removeItem('tt_user');
        localStorage.removeItem('tt_active_role');
        
        // Redirigir a login (sin causar bucle)
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
        
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;
export { API_URL };
