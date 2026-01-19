import apiClient from './apiClient';
import { LeaveRequest } from '../types';

export const solicitudesService = {
  getAll: async (params?: any): Promise<LeaveRequest[]> => {
    const response = await apiClient.get('/api/hr/solicitudes/', { params });
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  getById: async (id: string | number): Promise<LeaveRequest> => {
    const response = await apiClient.get(`/api/hr/solicitudes/${id}/`);
    return response.data;
  },

  approve: async (id: string | number): Promise<void> => {
    await apiClient.post(`/api/hr/solicitudes/${id}/aprobar/`);
  },

  reject: async (id: string | number, razon: string = ''): Promise<void> => {
    await apiClient.post(`/api/hr/solicitudes/${id}/rechazar/`, { razon });
  }
};

export default solicitudesService;
