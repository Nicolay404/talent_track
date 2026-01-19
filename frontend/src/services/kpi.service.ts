import apiClient from "./apiClient";

export interface DefinicionKPI {
  id?: number;
  empresa: string;
  nombre: string;
  descripcion: string;
  unidad_medida: string;
  frecuencia: string;
  meta_por_defecto: number;
}

export interface ResultadoKPI {
  id: number;
  definicion: number;
  definicion_nombre: string;
  definicion_unidad: string;
  definicion_meta: number;
  empleado: number;
  periodo: string;
  valor_actual: number;
  cumplimiento_pct: number;
  fecha_actualizacion: string;
}

export const kpiService = {
  getAllDefinitions: async (empresaId?: string) => {
    const response = await apiClient.get<DefinicionKPI[]>("/api/hr/definiciones-kpi/", {
      params: { empresa_id: empresaId },
    });
    return response.data;
  },
  createDefinition: async (data: DefinicionKPI) => {
    const response = await apiClient.post<DefinicionKPI>("/api/hr/definiciones-kpi/", data);
    return response.data;
  },
  getMyResults: async (periodo: string) => {
    const response = await apiClient.get<ResultadoKPI[]>("/api/hr/resultados-kpi/", {
      params: { periodo },
    });
    return response.data;
  },
};

export default kpiService;
