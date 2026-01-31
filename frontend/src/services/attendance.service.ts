import apiClient from './apiClient';
import { AttendanceRecord } from '../types';

export interface AttendanceStats {
    puntualidad_pct: number;
    promedio_horas: number;
    total_eventos_mes: number;
    total_dias?: number;
    tardanzas_count?: number;
    tardanzas?: Array<{
        empleado: string;
        fecha: string;
        hora: string;
    }>;
}

export const attendanceService = {
  getAll: async (params?: any): Promise<AttendanceRecord[]> => {
    const response = await apiClient.get('/api/hr/asistencia/', { params });
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  getAdminStats: async (): Promise<AttendanceStats> => {
    const response = await apiClient.get('/api/hr/asistencia-admin/stats/');
    return response.data;
  },

  getAttendanceStats: async (): Promise<AttendanceStats> => {
    const response = await apiClient.get('/api/hr/asistencia/stats/');
    return response.data;
  }
};

export default attendanceService;
