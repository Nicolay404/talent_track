import apiClient from './apiClient';
import { User, Company, CompanyDetail, AttendanceRecord, LeaveRequest, Task, Document, DashboardStats, KPI, Employee, Sucursal } from '../types';

// ==================== UTILIDADES ====================
/**
 * Extrae datos de una respuesta que puede ser paginada o un array directo.
 * Maneja ambos formatos:
 * - Paginado: { count, next, previous, results: [...] }
 * - Array directo: [...]
 */
function extractArrayFromResponse<T>(data: any): T[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data?.results && Array.isArray(data.results)) {
    return data.results;
  }
  return [];
}

// ==================== SERVICIOS DE USUARIOS ====================
export const servicioUsuarios = {
  obtenerUsuarioActual: async (): Promise<User> => {
    const respuesta = await apiClient.get<User>('/api/users/users/me/');
    return respuesta.data;
  },

  listarUsuarios: async (filtros?: { empresaId?: string; roleId?: number }): Promise<User[]> => {
    const params: any = {};
    if (filtros?.empresaId) params.empresa_id = filtros.empresaId;
    if (filtros?.roleId) params.role_id = filtros.roleId;
    
    const respuesta = await apiClient.get('/api/users/users/', { params });
    
    return extractArrayFromResponse<User>(respuesta.data);
  },

  obtenerUsuario: async (id: string): Promise<User> => {
    const respuesta = await apiClient.get<User>(`/api/users/users/${id}/`);
    return respuesta.data;
  },

  crearUsuario: async (datos: Partial<User>): Promise<User> => {
    const respuesta = await apiClient.post<User>('/api/users/users/', datos);
    return respuesta.data;
  },

  actualizarUsuario: async (id: string, datos: Partial<User>): Promise<User> => {
    const respuesta = await apiClient.patch<User>(`/api/users/users/${id}/`, datos);
    return respuesta.data;
  },

  eliminarUsuario: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/users/users/${id}/`);
  },

  asignarRol: async (usuarioId: string, rolId: number): Promise<void> => {
    await apiClient.post(`/api/users/users/${usuarioId}/assign_role/`, { role_id: rolId });
  },

  subirAvatar: async (archivo: File): Promise<User> => {
    const formData = new FormData();
    formData.append('avatar', archivo);
    const respuesta = await apiClient.post<User>('/api/users/users/upload_avatar/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return respuesta.data;
  },

  eliminarAvatar: async (): Promise<void> => {
    await apiClient.delete('/api/users/users/delete_avatar/');
  },

  actualizarPerfil: async (datos: Partial<User>): Promise<User> => {
    const respuesta = await apiClient.patch<User>('/api/users/users/update_profile/', datos);
    return respuesta.data;
  },

  listarRoles: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/users/roles/');
    return extractArrayFromResponse(respuesta.data);
  },

  removerRol: async (usuarioId: string, rolId: number): Promise<void> => {
    await apiClient.post(`/api/users/users/${usuarioId}/remove_role/`, { role_id: rolId });
  },
};

// ==================== SERVICIOS DE EMPRESAS ====================
export const servicioEmpresas = {
    cambiarEstadoEmpresa: async (empresaId: string, nuevoEstado: string): Promise<void> => {
      if (nuevoEstado === 'ACTIVO') {
        await apiClient.post(`/api/companies/empresas/${empresaId}/activar/`);
      } else {
        await apiClient.post(`/api/companies/empresas/${empresaId}/desactivar/`);
      }
    },
  listarEmpresas: async (): Promise<Company[]> => {
    const respuesta = await apiClient.get('/api/companies/empresas/');
    return extractArrayFromResponse(respuesta.data);
  },

  obtenerEmpresa: async (id: string): Promise<Company> => {
  const respuesta = await apiClient.get<CompanyDetail>(`/api/companies/empresas/${id}/`);
  return respuesta.data;
  },

  crearEmpresa: async (datos: Partial<Company> & { admin_rrhh?: { email: string; password: string; username?: string } }): Promise<Company> => {
    const respuesta = await apiClient.post<Company>('/api/companies/empresas/', datos);
    return respuesta.data;
  },

  actualizarEmpresa: async (id: string, datos: Partial<Company>): Promise<Company> => {
    const respuesta = await apiClient.patch<Company>(`/api/companies/empresas/${id}/`, datos);
    return respuesta.data;
  },

  obtenerUsuariosEmpresa: async (empresaId: string): Promise<User[]> => {
    const respuesta = await apiClient.get(`/api/companies/empresas/${empresaId}/usuarios/`);
    return extractArrayFromResponse(respuesta.data);
  },

  crearAdminEmpresa: async (empresaId: string, datos: { email: string; password: string; username?: string }): Promise<{ detail: string; user_id: string }> => {
    const respuesta = await apiClient.post(`/api/companies/empresas/${empresaId}/crear_admin_empresa/`, datos);
    return respuesta.data;
  },

  cambiarPlan: async (empresaId: string, plan: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/companies/empresas/${empresaId}/cambiar_plan/`, { plan });
    return respuesta.data;
  },

  eliminarEmpresa: async (empresaId: string): Promise<void> => {
    await apiClient.post(`/api/companies/empresas/${empresaId}/eliminar_logica/`);
  },
};

// ==================== SERVICIOS DE EMPLEADOS ====================
export const servicioEmpleados = {
  listarEmpleados: async (filtros?: { manager_id?: string }): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/hr/empleados/', { params: filtros });
    return extractArrayFromResponse<any>(respuesta.data);
  },

  obtenerMiPerfil: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/hr/empleados/mi_perfil/');
    return respuesta.data;
  },

  actualizarMiPerfil: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.patch('/api/rrhh/empleados/mi_perfil/', datos);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE ASISTENCIA ====================
export const servicioAsistencia = {
  listarRegistros: async (filtros?: {
    usuarioId?: string;
    fechaInicio?: string;
    fechaFin?: string;
  }): Promise<AttendanceRecord[]> => {
    const respuesta = await apiClient.get('/api/hr/asistencia/', {
      params: filtros,
    });
    return extractArrayFromResponse(respuesta.data);
  },

  obtenerRegistro: async (id: string): Promise<AttendanceRecord> => {
    const respuesta = await apiClient.get<AttendanceRecord>(`/api/rrhh/asistencia/${id}/`);
    return respuesta.data;
  },

  registrarEntrada: async (datos: { location?: string }): Promise<AttendanceRecord> => {
    const respuesta = await apiClient.post<AttendanceRecord>('/api/rrhh/asistencia/registrar_entrada/', datos);
    return respuesta.data;
  },

  registrarSalida: async (registroId: string): Promise<AttendanceRecord> => {
    const respuesta = await apiClient.post<AttendanceRecord>(
      `/api/rrhh/asistencia/registrar_salida/`
    );
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE SOLICITUDES ====================
export const servicioSolicitudes = {
  listarSolicitudes: async (filtros?: {
    usuarioId?: string;
    estado?: string;
    tipo?: string;
  }): Promise<LeaveRequest[]> => {
    const respuesta = await apiClient.get('/api/hr/solicitudes-ausencia/', {
      params: filtros,
    });
    return extractArrayFromResponse(respuesta.data);
  },

  obtenerSolicitud: async (id: string): Promise<LeaveRequest> => {
    const respuesta = await apiClient.get<LeaveRequest>(`/api/hr/solicitudes-ausencia/${id}/`);
    return respuesta.data;
  },

  crearSolicitud: async (datos: Partial<LeaveRequest>): Promise<LeaveRequest> => {
    const respuesta = await apiClient.post<LeaveRequest>('/api/hr/solicitudes-ausencia/', datos);
    return respuesta.data;
  },

  aprobarSolicitud: async (id: string, razon?: string): Promise<LeaveRequest> => {
    const respuesta = await apiClient.post<LeaveRequest>(`/api/hr/solicitudes-ausencia/${id}/aprobar/`, {
      razon,
    });
    return respuesta.data;
  },

  rechazarSolicitud: async (id: string, razon: string): Promise<LeaveRequest> => {
    const respuesta = await apiClient.post<LeaveRequest>(`/api/hr/solicitudes-ausencia/${id}/rechazar/`, {
      razon,
    });
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE PROYECTOS ====================
export const servicioProyectos = {
  listarProyectos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/hr/proyectos/');
    return extractArrayFromResponse<any>(respuesta.data);
  },

  getProjects: async (): Promise<any[]> => {
    return servicioProyectos.listarProyectos();
  },

  listarProjects: async (): Promise<any[]> => {
    return servicioProyectos.listarProyectos();
  },

  listar: async (): Promise<any[]> => {
    return servicioProyectos.listarProyectos();
  },

  obtenerProyecto: async (id: string): Promise<any> => {
    const respuesta = await apiClient.get(`/api/hr/proyectos/${id}/`);
    return respuesta.data;
  },

  obtener: async (id: string): Promise<any> => {
    const respuesta = await apiClient.get(`/api/hr/proyectos/${id}/`);
    return respuesta.data;
  },

  crearProyecto: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/hr/proyectos/', datos);
    return respuesta.data;
  },

  crear: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/hr/proyectos/', datos);
    return respuesta.data;
  },

  actualizarProyecto: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/hr/proyectos/${id}/`, datos);
    return respuesta.data;
  },

  actualizar: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/hr/proyectos/${id}/`, datos);
    return respuesta.data;
  },

  eliminarProyecto: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/hr/proyectos/${id}/`);
  },
};

// ==================== SERVICIOS DE HITOS ====================
export const servicioHitos = {
  listarPorProyecto: async (proyectoId: string): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/hr/hitos/', {
      params: { proyecto: proyectoId },
    });
    return extractArrayFromResponse<any>(respuesta.data);
  },

  crear: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/hr/hitos/', datos);
    return respuesta.data;
  },

  actualizar: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/hr/hitos/${id}/`, datos);
    return respuesta.data;
  },

  eliminar: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/hr/hitos/${id}/`);
  },
};

// ==================== SERVICIOS DE TAREAS ====================
export const servicioTareas = {
  listarTareas: async (filtros?: {
    asignadoA?: string;
    estado?: string;
    proyecto?: string;
  }): Promise<Task[]> => {
    const respuesta = await apiClient.get('/api/hr/tareas/', { params: filtros });
    return extractArrayFromResponse<Task>(respuesta.data);
  },

  getMyTeamTasks: async (): Promise<Task[]> => {
    const respuesta = await apiClient.get('/api/hr/tareas/');
    return extractArrayFromResponse<Task>(respuesta.data);
  },

  getMySubordinates: async (): Promise<Employee[]> => {
    const respuesta = await apiClient.get('/api/hr/tareas/subordinados/');
    return extractArrayFromResponse<Employee>(respuesta.data);
  },

  obtenerTarea: async (id: string): Promise<Task> => {
    const respuesta = await apiClient.get<Task>(`/api/hr/tareas/${id}/`);
    return respuesta.data;
  },

  crearTarea: async (datos: Partial<Task>): Promise<Task> => {
    const respuesta = await apiClient.post<Task>('/api/hr/tareas/', datos);
    return respuesta.data;
  },

  createTask: async (datos: Partial<Task>): Promise<Task> => {
    const respuesta = await apiClient.post<Task>('/api/hr/tareas/', datos);
    return respuesta.data;
  },

  actualizarTarea: async (id: string, datos: any): Promise<Task> => {
    const payload = { ...datos };
    
    // Mapeo de campos frontend -> backend (Arquitectura TalentTrack)
    if (payload.status) {
      // Normalizar estado
      const s = payload.status.toLowerCase();
      if (s === 'pending' || s === 'pendiente') payload.estado = 'pendiente';
      else if (s === 'in progress' || s === 'en_progreso') payload.estado = 'en_progreso';
      else if (s === 'completed' || s === 'completada') payload.estado = 'completada';
      else if (s === 'cancelled' || s === 'cancelada') payload.estado = 'cancelada';
      
      delete payload.status;
    }

    if (payload.title) {
      payload.titulo = payload.title;
      delete payload.title;
    }

    if (payload.description) {
      payload.descripcion = payload.description;
      delete payload.description;
    }

    if (payload.assignedTo) {
      payload.asignado_a = payload.assignedTo;
      delete payload.assignedTo;
    }

    if (payload.dueDate) {
      payload.fecha_vencimiento = payload.dueDate;
      delete payload.dueDate;
    }

    if (payload.priority) {
      payload.prioridad = payload.priority.toLowerCase();
      delete payload.priority;
    }

    const respuesta = await apiClient.patch<Task>(`/api/hr/tareas/${id}/`, payload);
    return respuesta.data;
  },

  completarTarea: async (id: string): Promise<Task> => {
    const respuesta = await apiClient.post<Task>(`/api/hr/tareas/${id}/completar/`);
    return respuesta.data;
  },

  iniciarTarea: async (id: string): Promise<Task> => {
    const respuesta = await apiClient.post<Task>(`/api/hr/tareas/${id}/iniciar/`);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE DOCUMENTOS ====================
export const servicioDocumentos = {
  listarDocumentos: async (categoria?: string): Promise<Document[]> => {
    const params = categoria ? { tipo: categoria } : {};
    const respuesta = await apiClient.get('/api/hr/documentos/', { params });
    return extractArrayFromResponse(respuesta.data);
  },

  obtenerDocumento: async (id: string): Promise<Document> => {
    const respuesta = await apiClient.get<Document>(`/api/hr/documentos/${id}/`);
    return respuesta.data;
  },

  subirDocumento: async (formData: FormData): Promise<Document> => {
    const respuesta = await apiClient.post<Document>('/api/hr/documentos/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return respuesta.data;
  },

  descargarDocumento: async (id: number): Promise<Blob> => {
    const respuesta = await apiClient.get(`/api/hr/documentos/${id}/descargar/`, {
      responseType: 'blob',
    });
    return respuesta.data;
  },

  eliminarDocumento: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/rrhh/documentos-empleado/${id}/`);
  },
};

// ==================== SERVICIOS DE DASHBOARD ====================
export const servicioDashboard = {
  obtenerEstadisticas: async (filtros?: any): Promise<any> => {
    const respuesta = await apiClient.get('/api/companies/dashboard/estadisticas/', { params: filtros });
    return respuesta.data;
  },

  obtenerKPIs: async (usuarioId?: string, departamentoId?: string): Promise<KPI[]> => {
    const params: any = {};
    if (usuarioId) params.usuario_id = usuarioId;
    if (departamentoId) params.departamento_id = departamentoId;

    const respuesta = await apiClient.get<KPI[]>('/api/performance/kpis/', { params });
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE AUDITORÍA ====================
export const servicioAuditoria = {
  obtenerLogs: async (filtros?: {
    usuario_id?: string;
    accion?: string;
    entidad?: string;
    fechaInicio?: string;
    fechaFin?: string;
  }): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/auditoria/', { params: filtros });
    return extractArrayFromResponse(respuesta.data);
  },

  obtenerResumen: async (filtros?: any): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/auditoria/resumen/', { params: filtros });
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE CATÁLOGOS GLOBALES ====================
export const servicioCatalogos = {
  // Países
  obtenerPaises: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/catalogos/paises/');
    return extractArrayFromResponse(respuesta.data);
  },

  crearPais: async (data: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/catalogos/paises/', data);
    return respuesta.data;
  },

  editarPais: async (id: number | string, data: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/catalogos/paises/${id}/`, data);
    return respuesta.data;
  },

  eliminarPais: async (id: number | string): Promise<void> => {
    await apiClient.delete(`/api/catalogos/paises/${id}/`);
  },

  // Bancos
  obtenerBancos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/catalogos/bancos/');
    return extractArrayFromResponse(respuesta.data);
  },

  crearBanco: async (data: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/catalogos/bancos/', data);
    return respuesta.data;
  },

  editarBanco: async (id: number | string, data: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/catalogos/bancos/${id}/`, data);
    return respuesta.data;
  },

  eliminarBanco: async (id: number | string): Promise<void> => {
    await apiClient.delete(`/api/catalogos/bancos/${id}/`);
  },

  // Sectores industriales
  obtenerSectores: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/catalogos/sectores/');
    return extractArrayFromResponse(respuesta.data);
  },

  crearSector: async (data: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/catalogos/sectores/', data);
    return respuesta.data;
  },

  editarSector: async (id: number | string, data: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/catalogos/sectores/${id}/`, data);
    return respuesta.data;
  },

  eliminarSector: async (id: number | string): Promise<void> => {
    await apiClient.delete(`/api/catalogos/sectores/${id}/`);
  },

  // Monedas
  obtenerMonedas: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/catalogos/monedas/');
    return extractArrayFromResponse(respuesta.data);
  },

  crearMoneda: async (data: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/catalogos/monedas/', data);
    return respuesta.data;
  },

  editarMoneda: async (id: number | string, data: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/catalogos/monedas/${id}/`, data);
    return respuesta.data;
  },

  eliminarMoneda: async (id: number | string): Promise<void> => {
    await apiClient.delete(`/api/catalogos/monedas/${id}/`);
  },

  sincronizarMonedas: async (): Promise<any> => {
    const respuesta = await apiClient.post('/api/catalogos/monedas/sincronizar/');
    return respuesta.data;
  },

  // Feriados
  obtenerFeriados: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/catalogos/feriados/');
    return extractArrayFromResponse(respuesta.data);
  },

  crearFeriado: async (data: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/catalogos/feriados/', data);
    return respuesta.data;
  },

  editarFeriado: async (id: number | string, data: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/catalogos/feriados/${id}/`, data);
    return respuesta.data;
  },

  eliminarFeriado: async (id: number | string): Promise<void> => {
    await apiClient.delete(`/api/catalogos/feriados/${id}/`);
  },

  importarFeriadosNacionales: async (year: number, countryCode: string): Promise<any> => {
    const respuesta = await apiClient.post('/api/catalogos/feriados/importar_nacionales/', {
      year,
      country_code: countryCode
    });
    return respuesta.data;
  },

  // Tipos de Ausencia
  obtenerTiposAusencia: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/hr/tipos-ausencia/');
    return extractArrayFromResponse(respuesta.data);
  },

  crearTipoAusencia: async (data: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/hr/tipos-ausencia/', data);
    return respuesta.data;
  },

  editarTipoAusencia: async (id: number | string, data: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/hr/tipos-ausencia/${id}/`, data);
    return respuesta.data;
  },

  eliminarTipoAusencia: async (id: number | string): Promise<void> => {
    await apiClient.delete(`/api/hr/tipos-ausencia/${id}/`);
  },

  // Tipos de Contrato
  obtenerTiposContrato: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/hr/tipos-contrato/');
    return extractArrayFromResponse(respuesta.data);
  },

  crearTipoContrato: async (data: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/hr/tipos-contrato/', data);
    return respuesta.data;
  },

  editarTipoContrato: async (id: number | string, data: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/hr/tipos-contrato/${id}/`, data);
    return respuesta.data;
  },

  eliminarTipoContrato: async (id: number | string): Promise<void> => {
    await apiClient.delete(`/api/hr/tipos-contrato/${id}/`);
  },
};

// ==================== SERVICIOS DE SUCURSALES ====================
export const servicioSucursales = {
  listarSucursales: async (): Promise<Sucursal[]> => {
    const respuesta = await apiClient.get('/api/companies/sucursales/');
    return extractArrayFromResponse(respuesta.data);
  },

  obtenerSucursal: async (id: number): Promise<Sucursal> => {
    const respuesta = await apiClient.get<Sucursal>(`/api/companies/sucursales/${id}/`);
    return respuesta.data;
  },

  crearSucursal: async (datos: Omit<Sucursal, 'id' | 'creada_el'>): Promise<Sucursal> => {
    const respuesta = await apiClient.post<Sucursal>('/api/companies/sucursales/', datos);
    return respuesta.data;
  },

  actualizarSucursal: async (id: number, datos: Partial<Sucursal>): Promise<Sucursal> => {
    const respuesta = await apiClient.patch<Sucursal>(`/api/companies/sucursales/${id}/`, datos);
    return respuesta.data;
  },

  eliminarSucursal: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/companies/sucursales/${id}/`);
  },
};

// ==================== SERVICIOS DE SOPORTE ====================
export const servicioSoporte = {
  listarTickets: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/support/tickets/');
    return extractArrayFromResponse(respuesta.data);
  },

  obtenerTicket: async (id: string): Promise<any> => {
    const respuesta = await apiClient.get(`/api/support/tickets/${id}/`);
    return respuesta.data;
  },

  crearTicket: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/support/tickets/', datos);
    return respuesta.data;
  },
};

// ==================== EXPORTAR TODO ====================
export const serviciosAPI = {
  usuarios: servicioUsuarios,
  empresas: servicioEmpresas,
  empleados: servicioEmpleados,
  asistencia: servicioAsistencia,
  solicitudes: servicioSolicitudes,
  proyectos: servicioProyectos,
  tareas: servicioTareas,
  documentos: servicioDocumentos,
  dashboard: servicioDashboard,
  auditoria: servicioAuditoria,
  catalogos: servicioCatalogos,
  sucursales: servicioSucursales,
  soporte: servicioSoporte,
};

export default serviciosAPI;
