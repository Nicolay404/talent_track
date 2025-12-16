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
};

// ==================== SERVICIOS DE BANNERS ====================
export const servicioBanners = {
  listarBanners: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/banners/');
    return respuesta.data.results || respuesta.data;
  },

  crearBanner: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/banners/', datos);
    return respuesta.data;
  },

  actualizarBanner: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/core/banners/${id}/`, datos);
    return respuesta.data;
  },

  eliminarBanner: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/core/banners/${id}/`);
  },

  obtenerBannersActivos: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/banners/activos/');
    return respuesta.data;
  },

  obtenerTiposBanner: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/core/banners/tipos/');
    return respuesta.data;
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
    const respuesta = await apiClient.get('/api/core/sesiones/', { params });
    return respuesta.data.results || respuesta.data;
  },

  forzarDesconexion: async (datos: { sesion_ids?: string[]; usuario_id?: string; motivo: string }): Promise<any> => {
    const respuesta = await apiClient.post('/api/core/sesiones/forzar_desconexion/', datos);
    return respuesta.data;
  },

  obtenerResumenSesiones: async (): Promise<any> => {
    const respuesta = await apiClient.get('/api/core/sesiones/resumen/');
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

  obtenerResumen: async (dias?: number): Promise<any> => {
    const params = dias ? { dias } : {};
    const respuesta = await apiClient.get('/api/core/auditoria/resumen/', { params });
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

// ==================== SERVICIOS DE INTEGRACIONES ====================
export const servicioIntegraciones = {
  listarIntegraciones: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/integraciones/');
    return respuesta.data.results || respuesta.data;
  },

  crearIntegracion: async (datos: any): Promise<any> => {
    const respuesta = await apiClient.post('/api/rrhh/integraciones/', datos);
    return respuesta.data;
  },

  actualizarIntegracion: async (id: string, datos: any): Promise<any> => {
    const respuesta = await apiClient.patch(`/api/rrhh/integraciones/${id}/`, datos);
    return respuesta.data;
  },

  toggleEstado: async (id: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/rrhh/integraciones/${id}/toggle_estado/`);
    return respuesta.data;
  },

  probarConexion: async (id: string): Promise<any> => {
    const respuesta = await apiClient.post(`/api/rrhh/integraciones/${id}/probar_conexion/`);
    return respuesta.data;
  },

  obtenerTiposIntegracion: async (): Promise<any[]> => {
    const respuesta = await apiClient.get('/api/rrhh/integraciones/tipos/');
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
  integraciones: servicioIntegraciones,
  configAuth: servicioConfigAuth,
  empleadosExtendido: servicioEmpleadosExtendido,
};

export default serviciosExtendidos;
