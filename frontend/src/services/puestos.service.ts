import apiClient from './apiClient';

export interface Puesto {
  id: number;
  nombre: string;
  descripcion: string;
  nivel: string;
  salario_referencial: number;
  unidad: string | null;
  rol_asociado: string;
}

const puestosService = {
  listarPuestos: async (): Promise<Puesto[]> => {
    const response = await apiClient.get<any>('/api/hr/puestos/');
    // Manejar tanto respuesta directa como paginada (DRF)
    return Array.isArray(response.data) ? response.data : (response.data.results || []);
  },
  crearPuesto: async (data: Partial<Puesto>): Promise<Puesto> => {
    const response = await apiClient.post<Puesto>('/api/hr/puestos/', data);
    return response.data;
  },
  actualizarPuesto: async (id: number, data: Partial<Puesto>): Promise<Puesto> => {
    const response = await apiClient.patch<Puesto>(`/api/hr/puestos/${id}/`, data);
    return response.data;
  },
  eliminarPuesto: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/hr/puestos/${id}/`);
  }
};

export default puestosService;
