import apiClient from './apiClient';

export interface Evaluacion {
    id: number;
    empleado: number;
    nombre_empleado: string;
    puesto_empleado: string;
    foto_empleado: string | null;
    evaluador: number;
    nombre_evaluador: string;
    periodo: string;
    puntaje_general: number;
    comentarios: string;
    estado: 'BORRADOR' | 'COMPLETADA';
    creado_el: string;
}

export const performanceService = {
  getAll: async (params?: any): Promise<Evaluacion[]> => {
    const response = await apiClient.get('/api/hr/evaluaciones/', { params });
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  getTopPerformers: async (): Promise<Evaluacion[]> => {
    const response = await apiClient.get('/api/hr/evaluaciones/', {
        params: { ordering: '-puntaje_general' }
    });
    return Array.isArray(response.data) ? response.data : response.data.results || [];
  },

  create: async (data: any): Promise<Evaluacion> => {
    const response = await apiClient.post('/api/hr/evaluaciones/', data);
    return response.data;
  }
};

export default performanceService;
