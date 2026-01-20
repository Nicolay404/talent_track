import apiClient from "./apiClient";

export interface PlantillaContrato {
  id?: string;
  empresa: string;
  codigo?: string;
  nombre: string;
  tipo?: string;
  descripcion?: string;
  contenido: string;
  variables?: string[];
  requiere_firma_digital?: boolean;
  version?: string;
  activo?: boolean;
}

export const contractService = {
  getPlantillas: async () => {
    const response = await apiClient.get<any>("/api/rrhh/plantillas/");
    return response.data.results || response.data || [];
  },
  savePlantilla: async (data: PlantillaContrato) => {
    if (data.id) {
      const response = await apiClient.put<PlantillaContrato>(`/api/rrhh/plantillas/${data.id}/`, data);
      return response.data;
    }
    const response = await apiClient.post<PlantillaContrato>("/api/rrhh/plantillas/", data);
    return response.data;
  },
  previewContrato: async (plantillaId: string, variables: any) => {
    const response = await apiClient.post<{ contenido: string }>(
      `/api/rrhh/plantillas/${plantillaId}/preview/`,
      { variables }
    );
    return response.data;
  },
  generarContrato: async (data: {
    empleado_id: string;
    plantilla_id: string;
    fecha_inicio: string;
    fecha_fin?: string;
    salario_mensual: number;
    variables_extra?: any;
  }) => {
    const response = await apiClient.post("/api/rrhh/contratos/generar/", data);
    return response.data;
  },
  listarContratos: async () => {
    const response = await apiClient.get<any>("/api/rrhh/contratos/");
    return response.data.results || response.data || [];
  },
  getTiposContrato: async () => {
    const response = await apiClient.get("/api/rrhh/plantillas/tipos/");
    return response.data;
  },
};

export default contractService;
