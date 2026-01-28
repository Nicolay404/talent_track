import apiClient from './apiClient';

export interface OnboardingTarea {
    id: number;
    titulo: string;
    descripcion: string;
    rol_responsable: string;
    dia_esperado: number;
    completada: boolean;
    fecha_completado: string | null;
}

export interface OnboardingProceso {
    id: number;
    empleado: string;
    nombre_empleado: string;
    puesto_empleado: string;
    avatar_url: string | null;
    estado: 'PENDIENTE' | 'EN_PROGRESO' | 'COMPLETADO';
    progreso: number;
    tareas_completadas: number;
    total_tareas: number;
    fecha_inicio: string;
    fecha_fin: string | null;
    tareas?: OnboardingTarea[];
}

export interface OnboardingStats {
    en_progreso: number;
    completados: number;
    pendiente: number;
    total: number;
}

const onboardingService = {
    getAll: async (): Promise<OnboardingProceso[]> => {
        const response = await apiClient.get('/api/hr/onboarding/');
        return Array.isArray(response.data) ? response.data : (response.data.results || []);
    },

    getActiveProcesses: async (): Promise<OnboardingProceso[]> => {
        const response = await apiClient.get('/api/hr/onboarding/active/');
        return Array.isArray(response.data) ? response.data : (response.data.results || []);
    },

    getStats: async (): Promise<OnboardingStats> => {
        const response = await apiClient.get('/api/hr/onboarding/stats/');
        return response.data;
    },

    getById: async (id: number): Promise<OnboardingProceso> => {
        const response = await apiClient.get(`/api/hr/onboarding/${id}/`);
        return response.data;
    },

    toggleTask: async (taskId: number): Promise<{nuevo_progreso: number, completada: boolean, estado: string}> => {
        const response = await apiClient.post(`/api/hr/onboarding/${taskId}/check/`);
        return response.data;
    },

    completeTask: async (procesoId: number, taskId: number): Promise<{nuevo_progreso: number, estado: string}> => {
        const response = await apiClient.post(`/api/hr/onboarding/${procesoId}/check/`, { task_id: taskId });
        return response.data;
    },

    create: async (data: Partial<OnboardingProceso>): Promise<OnboardingProceso> => {
        const response = await apiClient.post('/api/hr/onboarding/', data);
        return response.data;
    },

    update: async (id: number, data: Partial<OnboardingProceso>): Promise<OnboardingProceso> => {
        const response = await apiClient.patch(`/api/hr/onboarding/${id}/`, data);
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await apiClient.delete(`/api/hr/onboarding/${id}/`);
    }
};

export default onboardingService;
