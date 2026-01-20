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

  updateTaskStatus: async (id: number, data: { progress?: number; status?: string }): Promise<Task> => {
    const response = await apiClient.patch<Task>(`/api/hr/tareas/${id}/`, data);
    return response.data;
  },
};

export default tasksService;
