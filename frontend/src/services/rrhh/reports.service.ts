import apiClient from "../apiClient";

export interface DashboardStats {
  total_empleados: number;
  asistencia_promedio: number;
  solicitudes_pendientes: number;
  rotacion: number;
}

export interface WeeklyAttendance {
  dia: string;
  asistencias: number;
  ausencias: number;
  tardanzas: number;
}

export interface SolicitudStats {
  tipo: string;
  cantidad: number;
  aprobadas: number;
  pendientes: number;
}

export const reportsService = {
  /**
   * Obtiene los indicadores clave del dashboard de reportes.
   */
  getDashboardStats: async (): Promise<DashboardStats> => {
    const response = await apiClient.get<DashboardStats>("/api/rrhh/analytics/kpis/");
    return response.data;
  },

  /**
   * Obtiene el resumen de asistencia de los últimos 7 días.
   */
  getWeeklyAttendance: async (): Promise<WeeklyAttendance[]> => {
    const response = await apiClient.get<WeeklyAttendance[]>("/api/rrhh/analytics/asistencia_semanal/");
    return response.data;
  },

  /**
   * Obtiene estadísticas de solicitudes agrupadas por tipo.
   */
  getSolicitudesStats: async (): Promise<SolicitudStats[]> => {
    const response = await apiClient.get<SolicitudStats[]>("/api/rrhh/analytics/solicitudes_tipo/");
    return response.data;
  },

  /**
   * Descarga un reporte en formato CSV.
   * @param type Tipo de reporte (asistencia, nomina, desempeno)
   */
  downloadReport: async (type: string): Promise<void> => {
    const response = await apiClient.get(`/api/rrhh/analytics/descargar/`, {
      params: { tipo: type },
      responseType: 'blob',
    });

    // Crear un link temporal para disparar la descarga en el navegador
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `reporte_${type}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    
    // Limpiar
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
};

export default reportsService;
