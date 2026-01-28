import apiClient from './apiClient';
import { Sucursal } from '../types';

export const branchService = {
  getAll: async (): Promise<Sucursal[]> => {
    const response = await apiClient.get('/api/companies/unidades/');
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  getById: async (id: string): Promise<Sucursal> => {
    const response = await apiClient.get(`/api/companies/unidades/${id}/`);
    return response.data;
  },

  create: async (data: Partial<Sucursal>): Promise<Sucursal> => {
    const response = await apiClient.post('/api/companies/unidades/', data);
    return response.data;
  },

  update: async (id: string, data: Partial<Sucursal>): Promise<Sucursal> => {
    const response = await apiClient.patch(`/api/companies/unidades/${id}/`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/companies/unidades/${id}/`);
  }
};
