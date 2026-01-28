import apiClient from './apiClient';

export interface Turno {
  id?: number;
  nombre: string;
  hora_entrada: string;
  hora_salida: string;
  dias_semana: string[];
  tolerancia_minutos: number;
  requiere_gps: boolean;
  requiere_foto: boolean;
}

export const turnoService = {
  getAll: async () => {
    const response = await apiClient.get<any>('/api/hr/turnos/');
    // Manejar tanto respuesta directa como paginada (DRF)
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  getById: async (id: number) => {
    const response = await apiClient.get<Turno>(`/api/hr/turnos/${id}/`);
    return response.data;
  },

  create: async (turno: Turno) => {
    const response = await apiClient.post<Turno>('/api/hr/turnos/', turno);
    return response.data;
  },

  update: async (id: number, turno: Partial<Turno>) => {
    const response = await apiClient.put<Turno>(`/api/hr/turnos/${id}/`, turno);
    return response.data;
  },

  delete: async (id: number) => {
    await apiClient.delete(`/api/hr/turnos/${id}/`);
  }
};
