import apiClient from '../apiClient';

export interface Solicitud {
  id: number;
  tipo_solicitud: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: "PENDIENTE" | "APROBADO" | "RECHAZADO";
  comentarios_gestion?: string;
  motivo: string;
  created_at: string;
}

export interface SolicitudCreateFormData {
  tipo_solicitud: string;
  fecha_inicio: string;
  fecha_fin: string;
  motivo: string;
  archivo?: File | null;
}

const requestsService = {
  getMyRequests: async (): Promise<Solicitud[]> => {
    const response = await apiClient.get<Solicitud[]>('/api/hr/solicitudes/me/');
    return response.data;
  },

  createRequest: async (formData: SolicitudCreateFormData): Promise<Solicitud> => {
    // Si hay un archivo, usamos FormData real para el post
    if (formData.archivo) {
      const data = new FormData();
      data.append('tipo_solicitud', formData.tipo_solicitud);
      data.append('fecha_inicio', formData.fecha_inicio);
      data.append('fecha_fin', formData.fecha_fin);
      data.append('motivo', formData.motivo);
      data.append('archivo', formData.archivo);

      const response = await apiClient.post<Solicitud>('/api/hr/solicitudes/me/', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    }

    const response = await apiClient.post<Solicitud>('/api/hr/solicitudes/me/', formData);
    return response.data;
  },

  escalateRequest: async (id: number): Promise<void> => {
    await apiClient.post(`/api/hr/solicitudes/${id}/escalar/`);
  },

  getSummary: async (): Promise<{ vacationDays: number, daysTaken: number, inProcess: number }> => {
    const response = await apiClient.get<any>("/api/hr/solicitudes-ausencia/summary/");
    return response.data;
  },
};

export default requestsService;
