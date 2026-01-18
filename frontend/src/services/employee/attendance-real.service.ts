// src/services/employee/attendance-real.service.ts
import apiClient from "../apiClient";

export interface AsistenciaRegistro {
  employee_id: number;
  fecha: string; // YYYY-MM-DD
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

const ENDPOINT = "/api/hr/asistencia-empleado"; // Updated to absolute path based on API_URL root

const AttendanceService = {
  registrarEntrada: async (data: AsistenciaRegistro) => {
    const formData = new FormData();
    formData.append("employee_id", data.employee_id.toString());
    formData.append("fecha", data.fecha);
    formData.append("hora_entrada", data.hora_entrada || "");
    
    // Fix: Validar que no sea null/undefined y limitar decimales para cumplir con DRF (max 6 digits)
    if (data.gps_lat !== undefined && data.gps_lat !== null) {
        formData.append("gps_lat", Number(data.gps_lat).toFixed(6));
    }
    if (data.gps_lng !== undefined && data.gps_lng !== null) {
        formData.append("gps_lng", Number(data.gps_lng).toFixed(6));
    }
    
    formData.append("imagen", data.imagen);

    const response = await apiClient.post(`${ENDPOINT}/entrada/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  registrarSalida: async (data: AsistenciaRegistro) => {
    const formData = new FormData();
    formData.append("employee_id", data.employee_id.toString());
    formData.append("fecha", data.fecha);
    formData.append("hora_salida", data.hora_salida || "");
    
    if (data.gps_lat !== undefined && data.gps_lat !== null) {
        formData.append("gps_lat", Number(data.gps_lat).toFixed(6));
    }
    if (data.gps_lng !== undefined && data.gps_lng !== null) {
        formData.append("gps_lng", Number(data.gps_lng).toFixed(6));
    }
    
    formData.append("imagen", data.imagen);

    const response = await apiClient.post(`${ENDPOINT}/salida/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  getHistorialReciente: async (employeeId: number): Promise<HistorialItem[]> => {
      const response = await apiClient.get(`${ENDPOINT}/historial-reciente/`, {
        params: { employee_id: employeeId }
      });
      return response.data;
  }
};

export default AttendanceService;
