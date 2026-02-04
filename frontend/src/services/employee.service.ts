import apiClient from './apiClient';
import { Employee } from '../types';

export const employeeService = {
  getAll: async (): Promise<Employee[]> => {
    const response = await apiClient.get('/api/rrhh/empleados/');
    // Handle both paginated and direct array responses
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  getById: async (id: string | number): Promise<Employee> => {
    const response = await apiClient.get(`/api/rrhh/empleados/${id}/`);
    return response.data;
  },

  create: async (data: Partial<Employee>): Promise<Employee> => {
    const response = await apiClient.post('/api/rrhh/empleados/', data);
    return response.data;
  },

  update: async (id: string | number, data: Partial<Employee>): Promise<Employee> => {
    const response = await apiClient.patch(`/api/rrhh/empleados/${id}/`, data);
    return response.data;
  },

  delete: async (id: string | number): Promise<void> => {
    await apiClient.delete(`/api/rrhh/empleados/${id}/`);
  },

  getPosiblesManagers: async (): Promise<Employee[]> => {
    const response = await apiClient.get('/api/rrhh/empleados/posibles_managers/');
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  getProximosCumpleanos: async (): Promise<any[]> => {
    const response = await apiClient.get('/api/rrhh/empleados/proximos_cumpleanos/');
    return response.data;
  }
};
