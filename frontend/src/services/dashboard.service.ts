import apiClient from './apiClient';

export interface RRHHDashboardStats {
    total_empleados: number;
    onboarding_activos: number;
    ausencias_hoy: number;
    promedio_asistencia: number;
}

const dashboardService = {
    getStats: async (): Promise<RRHHDashboardStats> => {
        const response = await apiClient.get('/api/hr/dashboard-stats/');
        return response.data;
    }
};

export default dashboardService;
