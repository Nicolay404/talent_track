import apiClient from '../apiClient';

export interface Task {
  id: number;
  title: string;
  description?: string;
  dueDate: string;
  progress: number;
  status: "Pending" | "In Progress" | "Completed" | "Cancelled";
  priority: "High" | "Medium" | "Low";
}

const tasksService = {
  getMyTasks: async (): Promise<Task[]> => {
    const response = await apiClient.get<Task[]>('/api/hr/tareas/me/');
    return response.data;
  },

  actualizarTarea: async (id: number, data: { estado?: string; progreso?: number }): Promise<Task> => {
    // Mapeo para compatibilidad con la API que espera nombres en inglés
    const mappedData: any = {};
    if (data.estado) {
      const statusMap: Record<string, string> = {
        'PENDIENTE': 'Pending',
        'EN_PROGRESO': 'In Progress',
        'COMPLETADA': 'Completed'
      };
      mappedData.status = statusMap[data.estado] || data.estado;
    }
    if (data.progreso !== undefined) {
      mappedData.progress = data.progreso;
    }

    const response = await apiClient.patch<Task>(`/api/hr/tareas/${id}/`, mappedData);
    return response.data;
  },
};

export default tasksService;
