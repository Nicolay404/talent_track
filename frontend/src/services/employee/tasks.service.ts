import apiClient from '../apiClient';

export interface Task {
  id: string; // Se cambió a string por el uso de UUIDs en el backend
  title: string;
  description?: string;
  dueDate: string;
  progress: number;
  status: "Pending" | "In Progress" | "Completed" | "Cancelled";
  priority: "High" | "Medium" | "Low";
}

export interface Project {
  id: string;
  nombre: string;
  descripcion?: string;
}

const tasksService = {
  getMyTasks: async (proyectoId?: string): Promise<Task[]> => {
    let url = '/api/hr/tareas/me/';
    if (proyectoId && proyectoId !== 'all') {
      url += `?proyecto=${proyectoId}`;
    }
    const response = await apiClient.get<any>(url);
    // Manejar paginación por si acaso se habilita en el futuro para este endpoint
    if (response.data && response.data.results && Array.isArray(response.data.results)) {
      return response.data.results;
    }
    return Array.isArray(response.data) ? response.data : [];
  },

  getProjects: async (): Promise<Project[]> => {
    const response = await apiClient.get<any>('/api/hr/proyectos/');
    // Manejar paginación si existe
    if (response.data && response.data.results && Array.isArray(response.data.results)) {
      return response.data.results;
    }
    // Si no está paginado, retornar los datos directamente si es un array
    return Array.isArray(response.data) ? response.data : [];
  },

  actualizarTarea: async (id: string | number, data: { estado?: string; progreso?: number }): Promise<Task> => {
    const mappedData: any = {};
    
    // El backend espera 'estado' en minúsculas (pendiente, en_progreso, completada)
    if (data.estado) {
      mappedData.estado = data.estado.toLowerCase();
    }
    
    // El backend espera 'progreso' (0-100)
    if (data.progreso !== undefined) {
      mappedData.progreso = data.progreso;
    }

    const response = await apiClient.patch<Task>(`/api/hr/tareas/${id}/`, mappedData);
    return response.data;
  },
};

export default tasksService;
