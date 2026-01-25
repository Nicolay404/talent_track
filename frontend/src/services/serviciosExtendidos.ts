/**
 * Servicios API extendidos para nuevas funcionalidades del sistema.
 * Incluye: roles/permisos, catálogos, alertas, configuración, KPIs, contratos, etc.
 */
import apiClient from './apiClient';

// ==================== SERVICIOS DE ROLES Y PERMISOS ====================
export const servicioRolesPermisos = {
  // Roles extendidos
  listarRoles: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/users/roles-extended/');
    return respuesta.data.results || respuesta.data;
  },

  obtenerRol: async (id: number): Promise<any> => {
    const respuesta = await apiClient.get(`/api/users/roles-extended/${id}/`);
    return respuesta.data;
  },

  cambiarEstadoRol: async (id: number, estado: 'activo' | 'inactivo'): Promise<any> => {
    const respuesta = await apiClient.post(`/api/users/roles-extended/${id}/cambiar_estado/`, { estado });
    return respuesta.data;
  },

  obtenerPermisosRol: async (rolId: number): Promise<any> => {
    const respuesta = await apiClient.get(`/api/users/roles-extended/${rolId}/permisos/`);
    return respuesta.data;
  },

  asignarPermisosRol: async (rolId: number, permisosIds: number[]): Promise<any> => {
    const respuesta = await apiClient.post(`/api/users/roles-extended/${rolId}/permisos/`, { permisos_ids: permisosIds });
    return respuesta.data;
  },

  removerPermisosRol: async (rolId: number, permisosIds: number[]): Promise<any> => {
    const respuesta = await apiClient.delete(`/api/users/roles-extended/${rolId}/permisos/`, { 
      data: { permisos_ids: permisosIds } 
    });
    return respuesta.data;
  },

  obtenerTodosPermisos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/users/roles-extended/todos_permisos/');
    return respuesta.data;
  },

  obtenerPlantillasRoles: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/users/roles/templates/');
    return respuesta.data;
  },

  // Permisos
  listarPermisos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/users/permisos/');
    return respuesta.data.results || respuesta.data;
  },

  crearPermiso: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/users/permisos/', datos);
    return respuesta.data;
  },

  obtenerCategoriasPermisos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/users/permisos/categorias/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE CATÁLOGOS ====================
export const servicioCatalogos = {
  // Tipos de ausencia
  listarTiposAusencia: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/tipos-ausencia/');
    return respuesta.data.results || respuesta.data;
  },

  crearTipoAusencia: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/tipos-ausencia/', datos);
    return respuesta.data;
  },

  actualizarTipoAusencia: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/tipos-ausencia/${id}/`, datos);
    return respuesta.data;
  },

  eliminarTipoAusencia: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/rrhh/tipos-ausencia/${id}/`);
  },

  obtenerTiposAusenciaActivos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/tipos-ausencia/activos/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE CALENDARIO ====================
export const servicioCalendario = {
  // Calendarios laborales
  listarCalendarios: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/calendarios/');
    return respuesta.data.results || respuesta.data;
  },

  crearCalendario: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/calendarios/', datos);
    return respuesta.data;
  },

  actualizarCalendario: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/calendarios/${id}/`, datos);
    return respuesta.data;
  },

  obtenerCalendarioActual: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/rrhh/calendarios/actual/');
    return respuesta.data;
  },

  agregarFeriado: async (calendarioId: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.post(`/api/rrhh/calendarios/${calendarioId}/agregar_feriado/`, datos);
    return respuesta.data;
  },

  // Feriados
  listarFeriados: async (ano?: number): Promise<any[]> => {
    const params = ano ? { ano } : {};
    const respuesta = await apiClient.get('/api/rrhh/feriados/por_ano/', { params });
    return respuesta.data;
  },

  crearFeriado: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/feriados/', datos);
    return respuesta.data;
  },

  actualizarFeriado: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/feriados/${id}/`, datos);
    return respuesta.data;
  },

  eliminarFeriado: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/rrhh/feriados/${id}/`);
  },

  obtenerTiposFeriado: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/feriados/tipos/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE KPIs ====================
export const servicioKPIs = {
  // Definiciones de KPIs
  listarDefinicionesKPI: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/definiciones-kpi/');
    return respuesta.data.results || respuesta.data;
  },

  crearDefinicionKPI: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/definiciones-kpi/', datos);
    return respuesta.data;
  },

  actualizarDefinicionKPI: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/definiciones-kpi/${id}/`, datos);
    return respuesta.data;
  },

  obtenerKPIsPorCategoria: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/rrhh/definiciones-kpi/por_categoria/');
    return respuesta.data;
  },

  obtenerTiposKPI: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/rrhh/definiciones-kpi/tipos/');
    return respuesta.data;
  },

  // KPIs de empleado
  listarKPIsEmpleado: async (empleadoId?: string): Promise<any[]> => {
    const params = empleadoId ? { empleado_id: empleadoId } : {};
    const respuesta = await apiClient.get('/api/rrhh/kpis-empleado/', { params });
    return respuesta.data.results || respuesta.data;
  },

  obtenerMisKPIs: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/kpis-empleado/mis_kpis/');
    return respuesta.data;
  },

  asignarKPIEmpleado: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/kpis-empleado/', datos);
    return respuesta.data;
  },

  actualizarValorKPI: async (id: string, valorActual: number): Promise<any> => {
    const respuesta = await apiClient.post(`/api/rrhh/kpis-empleado/${id}/actualizar_valor/`, { valor_actual: valorActual });
    return respuesta.data;
  },

  // Historial de un KPI por empleado (si el backend lo soporta)
  obtenerHistorialKPI: async (kpiId: string): Promise<{ date: string; value: number }[]> => {
    try {
      const respuesta = await apiClient.get(`/api/rrhh/kpis-empleado/${kpiId}/historial/`);
      return respuesta.data.results || respuesta.data;
    } catch (e) {
      // Si no existe el endpoint, devolver vacío para que el frontend simule datos
      return [];
    }
  },
};

// ==================== SERVICIOS DE CONTRATOS ====================
export const servicioContratos = {
  // Plantillas
  listarPlantillasContrato: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/plantillas-contrato/');
    return respuesta.data.results || respuesta.data;
  },

  crearPlantillaContrato: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/plantillas-contrato/', datos);
    return respuesta.data;
  },

  actualizarPlantillaContrato: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/plantillas-contrato/${id}/`, datos);
    return respuesta.data;
  },

  previewPlantilla: async (id: string, variables: Record<string, any>): Promise<any> => {
    const respuesta = await apiClient.post(`/api/rrhh/plantillas-contrato/${id}/preview/`, { variables });
    return respuesta.data;
  },

  obtenerTiposContrato: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/plantillas-contrato/tipos/');
    return respuesta.data;
  },

  // Contratos
  listarContratos: async (empleadoId?: string): Promise<any[]> => {
    const params = empleadoId ? { empleado_id: empleadoId } : {};
    const respuesta = await apiClient.get('/api/rrhh/contratos/', { params });
    return respuesta.data.results || respuesta.data;
  },

  generarContrato: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/contratos/generar/', datos);
    return respuesta.data;
  },

  firmarContratoEmpresa: async (id: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/rrhh/contratos/${id}/firmar_empresa/`);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE CONFIGURACIÓN DEL SISTEMA ====================
export const servicioConfiguracion = {
  listarConfiguraciones: async (categoria?: string): Promise<any[]> => {
    const params = categoria ? { categoria } : {};
    const respuesta = await apiClient.get('/api/core/configuracion/', { params });
    return respuesta.data.results || respuesta.data;
  },

  obtenerConfiguracion: async (clave: string): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/configuracion/por_clave/', { params: { clave } });
    return respuesta.data;
  },

  actualizarConfiguracion: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/core/configuracion/${id}/`, datos);
    return respuesta.data;
  },

  actualizarMultiplesConfiguraciones: async (configuraciones: any[]): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/configuracion/bulk_update/', { configuraciones });
    return respuesta.data;
  },

  obtenerConfigIdiomas: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/configuracion/idiomas/');
    return respuesta.data;
  },

  // Configuración global simplificada (singleton lógico)
  obtenerConfiguracionSistema: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/configuracion/');
    return respuesta.data;
  },

  actualizarConfiguracionSistema: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.put('/api/core/configuracion/', datos);
    return respuesta.data;
  },

  // Acciones de mantenimiento del sistema
  ejecutarBackupAhora: async (password: string): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/backup/run/', { password });
    return respuesta.data;
  },

  limpiarLogs: async (password: string): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/logs/clear/', { password });
    return respuesta.data;
  },

  restablecerSistema: async (password: string): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/configuracion/reset/', { password });
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE PLANTILLAS EMAIL ====================
export const servicioPlantillasEmail = {
  listarPlantillas: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/plantillas-email/');
    return respuesta.data.results || respuesta.data;
  },

  crearPlantilla: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/plantillas-email/', datos);
    return respuesta.data;
  },

  actualizarPlantilla: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/core/plantillas-email/${id}/`, datos);
    return respuesta.data;
  },

  previewPlantilla: async (id: string, variables: Record<string, any>): Promise<any> => {
    const respuesta = await apiClient.post(`/api/core/plantillas-email/${id}/preview/`, { variables });
    return respuesta.data;
  },

  obtenerTiposPlantilla: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/plantillas-email/tipos/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE TEXTOS LEGALES ====================
export const servicioTextosLegales = {
  listarTextos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/textos-legales/');
    return respuesta.data.results || respuesta.data;
  },

  crearTexto: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/textos-legales/', datos);
    return respuesta.data;
  },

  actualizarTexto: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/core/textos-legales/${id}/`, datos);
    return respuesta.data;
  },

  obtenerVigentes: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/textos-legales/vigentes/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE ALERTAS ====================
export const servicioAlertas = {
  listarAlertas: async (filtros?: { estado?: string; tipo?: string }): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/alertas/', { params: filtros });
    return respuesta.data.results || respuesta.data;
  },

  resolverAlerta: async (id: string, notasResolucion: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/core/alertas/${id}/resolver/`, { notas_resolucion: notasResolucion });
    return respuesta.data;
  },

  obtenerResumenAlertas: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/alertas/resumen/');
    return respuesta.data;
  },

  limpiarAlertas: async (): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/alertas/limpiar_alertas/');
    return respuesta.data;
  },

  crearAlerta: async (datos: { tipo?: string; titulo: string; descripcion?: string; prioridad?: string }): Promise<any> => {
    const payload = {
      tipo: datos.tipo || 'error_sistema',
      titulo: datos.titulo,
      descripcion: datos.descripcion || datos.titulo,
      prioridad: datos.prioridad || 'alta',
    };
    const respuesta = await apiClient.post('/api/core/alertas/', payload);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE BANNERS ====================
export const servicioBanners = {
  listarBanners: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/system-banners/');
    return respuesta.data.results || respuesta.data;
  },

  crearBanner: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/system-banners/', datos);
    return respuesta.data;
  },

  actualizarBanner: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/core/system-banners/${id}/`, datos);
    return respuesta.data;
  },

  eliminarBanner: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/core/system-banners/${id}/`);
  },

  obtenerBannersActivos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/active-banners/');
    return respuesta.data;
  },

  obtenerTiposBanner: async (): Promise<any[]> => {
    // Tipos fijos para SystemBanner
    return [
      { codigo: 'info', nombre: 'Información' },
      { codigo: 'warning', nombre: 'Advertencia' },
      { codigo: 'error', nombre: 'Error' },
      { codigo: 'critical', nombre: 'Crítico' },
    ];
  },
};

// ==================== SERVICIOS DE NOTIFICACIONES MASIVAS ====================
export const servicioNotificacionesMasivas = {
  listarNotificaciones: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/notificaciones-masivas/');
    return respuesta.data.results || respuesta.data;
  },

  crearNotificacion: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/notificaciones-masivas/', datos);
    return respuesta.data;
  },

  enviarNotificacion: async (id: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/core/notificaciones-masivas/${id}/enviar/`);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE SESIONES ====================
export const servicioSesiones = {
  listarSesionesActivas: async (usuarioId?: string): Promise<any[]> => {
    const params = usuarioId ? { usuario_id: usuarioId } : {};
    const respuesta = await apiClient.get('/api/core/sessions/', { params });
    return respuesta.data.results || respuesta.data;
  },

  forzarDesconexion: async (datos: { sesion_ids?: string[]; usuario_id?: string; motivo: string }): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/sessions/forzar_desconexion/', datos);
    return respuesta.data;
  },

  obtenerResumenSesiones: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/sessions/resumen/');
    return respuesta.data;
  },
  
  matarSesion: async (sesionId: string, motivo?: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/core/sessions/${sesionId}/matar/`, { motivo });
    return respuesta.data;
  },

  desconectarTodas: async (motivo?: string): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/sessions/desconectar_todas/', { motivo });
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE MÉTRICAS ====================
export const servicioMetricas = {
  listarMetricas: async (filtros?: { fecha_inicio?: string; fecha_fin?: string }): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/metricas/', { params: filtros });
    return respuesta.data.results || respuesta.data;
  },

  obtenerDashboard: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/metricas/dashboard/', { params });
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE REPORTES ====================
export const servicioReportes = {
  obtenerGlobales: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/reportes/globales/');
    return respuesta.data;
  },

  reporteUsoSistema: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/reportes/uso_sistema/', { params });
    return respuesta.data;
  },

  reporteSeguridad: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/reportes/seguridad/', { params });
    return respuesta.data;
  },

  reporteEmpleados: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/reportes/empleados/', { params });
    return respuesta.data;
  },

  exportarLogs: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/reportes/exportar_logs/', { params });
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE AUDITORÍA ====================
export const servicioAuditoria = {
  listarLogs: async (filtros?: {
    usuario_id?: string;
    accion?: string;
    entidad?: string;
    fecha_inicio?: string;
    fecha_fin?: string;
  }): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/auditoria/', { params: filtros });
    return respuesta.data.results || respuesta.data;
  },

  obtenerResumen: async (filtros?: {
    dias?: number;
    search?: string;
    entidad?: string;
    fecha_inicio?: string;
    fecha_fin?: string;
  }): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/auditoria/resumen/', { params: filtros });
    return respuesta.data;
  },

  obtenerIntentosLogin: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/auditoria/intentos_login/', { params });
    return respuesta.data;
  },

  obtenerAlertasSeguridad: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/auditoria/alertas_seguridad/', { params });
    return respuesta.data;
  },

  obtenerSesiones: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/auditoria/sesiones/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE USUARIOS EXTENDIDOS ====================
export const servicioUsuariosExtendido = {
  cambiarEstadoUsuario: async (usuarioId: string, estado: 'activo' | 'bloqueado'): Promise<any> => {
    const respuesta = await apiClient.post(`/api/users/users/${usuarioId}/cambiar_estado/`, { estado });
    return respuesta.data;
  },

  obtenerEstadisticas: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/users/users/estadisticas/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE FICHAJE ====================
export const servicioFichaje = {
  obtenerConfiguracion: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/rrhh/config-fichaje/mi_empresa/');
    return respuesta.data;
  },

  actualizarConfiguracion: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/config-fichaje/${id}/`, datos);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE CONFIGURACIÓN AUTH ====================
export const servicioConfigAuth = {
  obtenerConfiguracion: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/users/config-auth/actual/');
    return respuesta.data;
  },

  actualizarConfiguracion: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/users/config-auth/${id}/`, datos);
    return respuesta.data;
  },

  crearConfiguracion: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/users/config-auth/', datos);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE EMPLEADOS EXTENDIDOS ====================
export const servicioEmpleadosExtendido = {
  moverEmpleado: async (datos: {
    empleado_id: string;
    nuevo_puesto_id?: string;
    nueva_unidad_id?: string;
    fecha_efectiva: string;
    motivo: string;
  }): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/empleados-acciones/mover/', datos);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE DOCUMENTOS INSTITUCIONALES ====================
export const servicioDocumentosInstitucionales = {
  // CRUD de documentos
  listar: async (filtros?: { tipo?: string; estado?: string; alcance?: string }): Promise<any[]> => {
    const params = new URLSearchParams();
    if (filtros?.tipo) params.append('tipo', filtros.tipo);
    if (filtros?.estado) params.append('estado', filtros.estado);
    if (filtros?.alcance) params.append('alcance', filtros.alcance);
    const respuesta = await apiClient.get(`/api/rrhh/documentos-institucionales/?${params.toString()}`);
    return respuesta.data.results || respuesta.data;
  },

  obtener: async (id: string): Promise<any> => {
    const respuesta = await apiClient.get(`/api/rrhh/documentos-institucionales/${id}/`);
    return respuesta.data;
  },

  crear: async (datos: FormData): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/documentos-institucionales/', datos, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return respuesta.data;
  },

  actualizar: async (id: string, datos: FormData): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/documentos-institucionales/${id}/`, datos, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return respuesta.data;
  },

  eliminar: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/rrhh/documentos-institucionales/${id}/`);
  },

  // Versiones
  obtenerVersiones: async (documentoId: string): Promise<any[]> => {
    const respuesta = await apiClient.get(`/api/rrhh/documentos-institucionales/${documentoId}/versiones/`);
    return respuesta.data;
  },

  crearVersion: async (documentoId: string, datos: FormData): Promise<any> => {
    const respuesta = await apiClient.post(
      `/api/rrhh/documentos-institucionales/${documentoId}/nueva_version/`,
      datos,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return respuesta.data;
  },

  // Aprobación
  aprobar: async (documentoId: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/rrhh/documentos-institucionales/${documentoId}/aprobar/`);
    return respuesta.data;
  },

  // Asignación a unidades
  asignarUnidades: async (documentoId: string, datos: {
    departamento_ids: string[];
    obligatorio?: boolean;
    fecha_limite?: string;
    notificar?: boolean;
  }): Promise<any> => {
    const respuesta = await apiClient.post(
      `/api/rrhh/documentos-institucionales/${documentoId}/asignar_departamentos/`,
      datos
    );
    return respuesta.data;
  },

  obtenerUnidadesAsignadas: async (documentoId: string): Promise<any[]> => {
    const respuesta = await apiClient.get(
      `/api/rrhh/documentos-institucionales/${documentoId}/departamentos_asignados/`
    );
    return respuesta.data;
  },

  // Aceptaciones
  obtenerAceptaciones: async (documentoId: string): Promise<any> => {
    const respuesta = await apiClient.get(`/api/rrhh/documentos-institucionales/${documentoId}/aceptaciones/`);
    return respuesta.data;
  },

  // Catálogos
  obtenerTipos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/documentos-institucionales/tipos/');
    return respuesta.data;
  },

  obtenerEstados: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/documentos-institucionales/estados/');
    return respuesta.data;
  },

  obtenerResumen: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/rrhh/documentos-institucionales/resumen/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE ACEPTACIONES DE DOCUMENTOS ====================
export const servicioAceptacionesDocumentos = {
  listar: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/aceptaciones-documento/');
    return respuesta.data.results || respuesta.data;
  },

  aceptar: async (aceptacionId: string, comentarios?: string): Promise<any> => {
    const respuesta = await apiClient.post(
      `/api/rrhh/aceptaciones-documento/${aceptacionId}/aceptar/`,
      { comentarios }
    );
    return respuesta.data;
  },

  misPendientes: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/aceptaciones-documento/mis_pendientes/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE CUMPLIMIENTO DOCUMENTAL ====================
export const servicioCumplimientoDocumental = {
  listar: async (filtros?: { unidad?: string; periodo?: string }): Promise<any[]> => {
    const params = new URLSearchParams();
    if (filtros?.unidad) params.append('unidad', filtros.unidad);
    if (filtros?.periodo) params.append('periodo', filtros.periodo);
    const respuesta = await apiClient.get(`/api/rrhh/cumplimiento-documental/?${params.toString()}`);
    return respuesta.data.results || respuesta.data;
  },

  generar: async (datos: { unidad_id?: string; periodo?: string }): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/cumplimiento-documental/generar/', datos);
    return respuesta.data;
  },

  resumenEmpresa: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/rrhh/cumplimiento-documental/resumen_empresa/');
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE KPIS INSTITUCIONALES ====================
export const servicioKPIsInstitucionales = {
  listar: async (filtros?: { categoria?: string; activo?: boolean }): Promise<any[]> => {
    const params = new URLSearchParams();
    if (filtros?.categoria) params.append('categoria', filtros.categoria);
    if (filtros?.activo !== undefined) params.append('activo', String(filtros.activo));
    const respuesta = await apiClient.get(`/api/core/kpis-institucionales/?${params.toString()}`);
    return respuesta.data.results || respuesta.data;
  },

  obtener: async (id: number): Promise<any> => {
    const respuesta = await apiClient.get(`/api/core/kpis-institucionales/${id}/`);
    return respuesta.data;
  },

  crear: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/kpis-institucionales/', datos);
    return respuesta.data;
  },

  actualizar: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/core/kpis-institucionales/${id}/`, datos);
    return respuesta.data;
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/core/kpis-institucionales/${id}/`);
  },

  categorias: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/kpis-institucionales/categorias/');
    return respuesta.data;
  },

  resumen: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/kpis-institucionales/resumen/');
    return respuesta.data;
  },

  tendencia: async (id: number, meses?: number): Promise<any> => {
    const params = meses ? `?meses=${meses}` : '';
    const respuesta = await apiClient.get(`/api/core/kpis-institucionales/${id}/tendencia/${params}`);
    return respuesta.data;
  },

  registrarMedicion: async (id: number, datos: { valor: number; periodo?: string; notas?: string; unidad?: string }): Promise<any> => {
    const respuesta = await apiClient.post(`/api/core/kpis-institucionales/${id}/registrar_medicion/`, datos);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE MÉTRICAS DE PROCESOS ====================
export const servicioMetricasProcesos = {
  listar: async (filtros?: { proceso?: string; periodo?: string; unidad?: string }): Promise<any[]> => {
    const params = new URLSearchParams();
    if (filtros?.proceso) params.append('proceso', filtros.proceso);
    if (filtros?.periodo) params.append('periodo', filtros.periodo);
    if (filtros?.unidad) params.append('unidad', filtros.unidad);
    const respuesta = await apiClient.get(`/api/core/metricas-procesos/?${params.toString()}`);
    return respuesta.data.results || respuesta.data;
  },

  procesos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/metricas-procesos/procesos/');
    return respuesta.data;
  },

  generar: async (datos: { periodo?: string; procesos?: string[] }): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/metricas-procesos/generar/', datos);
    return respuesta.data;
  },

  resumen: async (periodo?: string): Promise<any> => {
    const params = periodo ? `?periodo=${periodo}` : '';
    const respuesta = await apiClient.get(`/api/core/metricas-procesos/resumen/${params}`);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE ALERTAS DE AUDITORÍA ====================
export const servicioAlertasAuditoria = {
  listar: async (filtros?: { tipo?: string; severidad?: string; estado?: string }): Promise<any[]> => {
    const params = new URLSearchParams();
    if (filtros?.tipo) params.append('tipo', filtros.tipo);
    if (filtros?.severidad) params.append('severidad', filtros.severidad);
    if (filtros?.estado) params.append('estado', filtros.estado);
    const respuesta = await apiClient.get(`/api/core/alertas-auditoria/?${params.toString()}`);
    return respuesta.data.results || respuesta.data;
  },

  obtener: async (id: number): Promise<any> => {
    const respuesta = await apiClient.get(`/api/core/alertas-auditoria/${id}/`);
    return respuesta.data;
  },

  tipos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/alertas-auditoria/tipos/');
    return respuesta.data;
  },

  nuevas: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/alertas-auditoria/nuevas/');
    return respuesta.data;
  },

  resumen: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/alertas-auditoria/resumen/');
    return respuesta.data;
  },

  revisar: async (id: number, datos: { accion: 'revisar' | 'resolver' | 'descartar'; resolucion?: string }): Promise<any> => {
    const respuesta = await apiClient.post(`/api/core/alertas-auditoria/${id}/revisar/`, datos);
    return respuesta.data;
  },
};

// ==================== SERVICIOS DE UMBRALES DE ALERTA ====================
export const servicioUmbralesAlerta = {
  listar: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/umbrales-alerta/');
    return respuesta.data.results || respuesta.data;
  },

  crear: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/umbrales-alerta/', datos);
    return respuesta.data;
  },

  actualizar: async (id: number, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/core/umbrales-alerta/${id}/`, datos);
    return respuesta.data;
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/core/umbrales-alerta/${id}/`);
  },
};

// ==================== SERVICIOS DE INFORMES DE AUDITORÍA ====================
export const servicioInformesAuditoria = {
  listar: async (filtros?: { tipo?: string; estado?: string }): Promise<any[]> => {
    const params = new URLSearchParams();
    if (filtros?.tipo) params.append('tipo', filtros.tipo);
    if (filtros?.estado) params.append('estado', filtros.estado);
    const respuesta = await apiClient.get(`/api/core/informes-auditoria/?${params.toString()}`);
    return respuesta.data.results || respuesta.data;
  },

  obtener: async (id: number): Promise<any> => {
    const respuesta = await apiClient.get(`/api/core/informes-auditoria/${id}/`);
    return respuesta.data;
  },

  tipos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/informes-auditoria/tipos/');
    return respuesta.data;
  },

  generar: async (datos: {
    tipo: string;
    titulo: string;
    fecha_inicio: string;
    fecha_fin: string;
    resumen_ejecutivo?: string;
    conclusiones?: string;
    kpis_incluidos?: string[];
    procesos_incluidos?: string[];
  }): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/informes-auditoria/generar/', datos);
    return respuesta.data;
  },

  firmar: async (id: number, password: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/core/informes-auditoria/${id}/firmar/`, { password });
    return respuesta.data;
  },

  descargarPdf: async (id: number): Promise<Blob> => {
    const respuesta = await apiClient.get(`/api/core/informes-auditoria/${id}/descargar_pdf/`, {
      responseType: 'blob',
    });
    return respuesta.data;
  },

  eliminar: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/core/informes-auditoria/${id}/`);
  },
};

// ==================== EXPORTAR TODO ====================
export const serviciosExtendidos = {
  rolesPermisos: servicioRolesPermisos,
  catalogos: servicioCatalogos,
  calendario: servicioCalendario,
  kpis: servicioKPIs,
  contratos: servicioContratos,
  configuracion: servicioConfiguracion,
  plantillasEmail: servicioPlantillasEmail,
  textosLegales: servicioTextosLegales,
  alertas: servicioAlertas,
  banners: servicioBanners,
  notificacionesMasivas: servicioNotificacionesMasivas,
  sesiones: servicioSesiones,
  metricas: servicioMetricas,
  reportes: servicioReportes,
  auditoria: servicioAuditoria,
  usuariosExtendido: servicioUsuariosExtendido,
  fichaje: servicioFichaje,
  configAuth: servicioConfigAuth,
  empleadosExtendido: servicioEmpleadosExtendido,
  documentosInstitucionales: servicioDocumentosInstitucionales,
  aceptacionesDocumentos: servicioAceptacionesDocumentos,
  cumplimientoDocumental: servicioCumplimientoDocumental,
  // Auditoría de procesos
  kpisInstitucionales: servicioKPIsInstitucionales,
  metricasProcesos: servicioMetricasProcesos,
  alertasAuditoria: servicioAlertasAuditoria,
  umbralesAlerta: servicioUmbralesAlerta,
  informesAuditoria: servicioInformesAuditoria,
};

export default serviciosExtendidos;
