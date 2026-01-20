import apiClient from './apiClient';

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
        // Manejar respuestas paginadas (results) o directas (array)
        return Array.isArray(response.data) ? response.data : (response.data.results || []);
    },

    getStats: async (): Promise<OnboardingStats> => {
        const response = await apiClient.get('/api/hr/onboarding/stats/');
        return response.data;
    },

    create: async (data: Partial<OnboardingProceso>): Promise<OnboardingProceso> => {
        const response = await apiClient.post('/api/hr/onboarding/', data);
        return response.data;
    },

    update: async (id: number, data: Partial<OnboardingProceso>): Promise<OnboardingProceso> => {
        const response = await apiClient.patch(`/api/hr/onboarding/${id}/`, data);
        return response.data;
    }
};

export default onboardingService;
