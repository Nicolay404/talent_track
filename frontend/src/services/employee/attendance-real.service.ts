// src/services/employee/attendance-real.service.ts
import apiClient from "../apiClient";

export interface AsistenciaRegistro {
  employee_id: string | number;
  fecha: string; // YYYY-MM-DD
  fecha_hora?: string; // ISO String para precisión exacta
  hora_entrada?: string; // HH:MM
  hora_salida?: string;
  gps_lat: number;
  gps_lng: number;
  imagen: File;
}

export interface HistorialItem {
  id: number; // Added id field
  fecha: string;
  hora_entrada: string;
  hora_salida: string | null;
  horas_trabajadas: number | null;
  ubicacion: string;
  tipo: string;
}

const ENDPOINT = "/api/hr/asistencias"; // URL corregida según registro de AsistenciasViewSet

const AttendanceService = {
  registrarAsistencia: async (data: AsistenciaRegistro) => {
    const formData = new FormData();
    formData.append("employee_id", data.employee_id.toString());
    formData.append("fecha", data.fecha);

    if (data.fecha_hora) {
      formData.append("fecha_hora", data.fecha_hora);
    }
    
    // GPS: Limitamos a 6 decimales para DRF
    if (data.gps_lat !== undefined && data.gps_lat !== null) {
        formData.append("gps_lat", Number(data.gps_lat).toFixed(6));
    }
    if (data.gps_lng !== undefined && data.gps_lng !== null) {
        formData.append("gps_lng", Number(data.gps_lng).toFixed(6));
    }
    
    // 2. Usar 'foto' como llave para request.FILES['foto']
    formData.append("foto", data.imagen);

    // 3. No hardcodeamos Content-Type para que el navegador ponga el boundary correcto
    const response = await apiClient.post(`${ENDPOINT}/registrar/`, formData);
    return response.data;
  },

  registrarEntrada: async (data: AsistenciaRegistro) => {
    return AttendanceService.registrarAsistencia(data);
  },

  registrarSalida: async (data: AsistenciaRegistro) => {
    return AttendanceService.registrarAsistencia(data);
  },

  getHistorialReciente: async (employeeId: number): Promise<HistorialItem[]> => {
      const response = await apiClient.get(`${ENDPOINT}/historial-reciente/`, {
        params: { employee_id: employeeId }
      });
      return response.data;
  }
};

export default AttendanceService;
