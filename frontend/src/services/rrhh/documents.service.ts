import apiClient from "../apiClient";

export interface DocumentoEmpleado {
  id: number;
  nombre: string;
  descripcion?: string;
  archivo: string;
  fecha_subida: string;
  tipo_documento: string;
  empleado: any;
}

export const documentsService = {
  /**
   * Obtiene todos los documentos de empleados (para administradores)
   */
  getDocuments: async (params?: any) => {
    const response = await apiClient.get("/api/rrhh/documentos-empleado/", { params });
    // Manejo de paginación DRF
    return response.data.results || response.data || [];
  },

  /**
   * Obtiene los documentos de un empleado específico
   */
  getDocumentsByEmployee: async (empleadoId: number | string) => {
    const response = await apiClient.get("/api/rrhh/documentos-empleado/", {
      params: { empleado_id: empleadoId },
    });
    return response.data.results || response.data || [];
  },

  /**
   * Sube un nuevo documento para un empleado
   */
  uploadDocument: async (formData: FormData) => {
    const response = await apiClient.post("/api/rrhh/documentos-empleado/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  /**
   * Elimina un documento
   */
  deleteDocument: async (id: number | string) => {
    const response = await apiClient.delete(`/api/rrhh/documentos-empleado/${id}/`);
    return response.data;
  }
};

export default documentsService;
