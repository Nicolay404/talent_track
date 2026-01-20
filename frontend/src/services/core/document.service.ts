import apiClient from "../apiClient";

export interface DocumentoInstitucional {
  id: number;
  titulo: string;
  descripcion?: string;
  archivo?: string;
  version: string;
  es_obligatorio: boolean;
  tipo: string;
}

export const documentService = {
  /**
   * Obtiene la lista de documentos institucionales
   */
  getInstitucionales: async (params?: any) => {
    const response = await apiClient.get("/api/core/documentos-institucionales/", {
      params,
    });
    // Manejo de paginación DRF
    return response.data.results || response.data || [];
  },

  /**
   * Obtiene un resumen de documentos institucionales por empresa
   */
  getResumenInstitucionales: async (empresaId?: string) => {
    const response = await apiClient.get("/api/core/documentos-institucionales/resumen/", {
      params: { empresa_id: empresaId },
    });
    return response.data;
  },

  /**
   * Obtiene los tipos de documentos institucionales disponibles
   */
  getTiposInstitucionales: async () => {
    const response = await apiClient.get("/api/core/documentos-institucionales/tipos/");
    return response.data;
  },

  /**
   * Crea o sube un nuevo documento institucional
   */
  crearInstitucional: async (data: any) => {
    const response = await apiClient.post("/api/core/documentos-institucionales/", data);
    return response.data;
  },

  /**
   * Obtiene el historial de versiones de un documento
   */
  getVersionesInstitucionales: async (id: string | number) => {
    const response = await apiClient.get(`/api/core/documentos-institucionales/${id}/versiones/`);
    return response.data.results || response.data || [];
  }
};

export default documentService;
