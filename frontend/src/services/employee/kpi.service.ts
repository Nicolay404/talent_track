import apiClient from '../apiClient';

export interface KPI {
  id: number;
  definicion: {
    nombre: string;
    descripcion: string;
  };
  valor: number;
  periodo: string;
  comentarios?: string;
}

const kpiService = {
  getMyKPIs: async (): Promise<KPI[]> => {
    const response = await apiClient.get<KPI[]>('/api/hr/kpis/me/');
    return response.data;
  }
};

export default kpiService;
