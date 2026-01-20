  import apiClient from "./apiClient";

  export const documentService = {
    getDocumentsByEmployee: async (empleadoId: number) => {
      const response = await apiClient.get("/api/rrhh/documentos-empleado/", {
        params: { empleado_id: empleadoId },
      });
      return response.data;
    },
    uploadDocument: async (formData: FormData) => {
      const response = await apiClient.post("/api/rrhh/documentos-empleado/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    },
    getInstitucionales: async (params?: any) => {
      const response = await apiClient.get("/api/core/documentos-institucionales/", {
        params,
      });
      return response.data;
    },
    getResumenInstitucionales: async (empresaId?: string) => {
      const response = await apiClient.get("/api/core/documentos-institucionales/resumen/", {
        params: { empresa_id: empresaId },
      });
      return response.data;
    },
    getTiposInstitucionales: async () => {
      const response = await apiClient.get("/api/core/documentos-institucionales/tipos/");
      return response.data;
    },
    crearInstitucional: async (data: any) => {
      const response = await apiClient.post("/api/core/documentos-institucionales/", data);
      return response.data;
    },
    getVersionesInstitucionales: async (id: string) => {
      const response = await apiClient.get(`/api/core/documentos-institucionales/${id}/versiones/`);
      return response.data;
    },
  };

  export default documentService;
