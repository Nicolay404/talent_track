import apiClient from '../apiClient';

/**
 * Interfaz que representa el documento tal cual viene del Backend (Django)
 */
export interface Documento {
  id: number | string;
  nombre: string;
  descripcion?: string;
  archivo: string; // URL del archivo
  fecha_subida: string;
  categoria: string; // 'Personal' | 'Laboral'
  es_valido: boolean;
}

const documentsService = {
  /**
   * Obtiene la lista de documentos del empleado logueado
   */
  getMyDocuments: async (): Promise<Documento[]> => {
    const response = await apiClient.get<any>('/api/rrhh/documentos-empleado/me/');
    return response.data.results || response.data || [];
  },

  /**
   * Helper para obtener la URL de descarga (si el backend devuelve rutas relativas)
   */
  getDownloadUrl: (path: string): string => {
    if (path.startsWith('http')) return path;
    const baseURL = apiClient.defaults.baseURL || 'http://127.0.0.1:8000';
    return `${baseURL}${path.startsWith('/') ? '' : '/'}${path}`;
  }
};

export default documentsService;
