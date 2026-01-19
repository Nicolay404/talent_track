import apiClient from "./apiClient";

export interface PlantillaContrato {
  id?: number;
  empresa: string;
  nombre: string;
  contenido: string;
  variables_detectadas?: any;
  activo?: boolean;
}

export const contractService = {
  getPlantillas: async () => {
    const response = await apiClient.get<PlantillaContrato[]>("/hr/plantillas-contrato/");
    return response.data;
  },
  savePlantilla: async (data: PlantillaContrato) => {
    if (data.id) {
      const response = await apiClient.put<PlantillaContrato>(`/hr/plantillas-contrato/${data.id}/`, data);
      return response.data;
    }
    const response = await apiClient.post<PlantillaContrato>("/hr/plantillas-contrato/", data);
    return response.data;
  },
  previewContrato: async (plantillaId: number, empleadoId: number) => {
    const response = await apiClient.post<{ documento_completo: string }>(
      `/hr/plantillas-contrato/${plantillaId}/completar/`,
      { empleado_id: empleadoId }
    );
    return response.data;
  },
};

export default contractService;
