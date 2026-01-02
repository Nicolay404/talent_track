/**
 * Constantes del sistema TalentTrack
 * 
 * Centraliza todos los valores constantes del frontend.
 * 
 * BENEFICIOS:
 * - Un solo lugar para cambiar valores
 * - Evita valores "mágicos" en el código
 * - Facilita el mantenimiento
 */

// =============================================================================
// CONFIGURACIÓN DE API
// =============================================================================
export const API_CONFIG = {
  // Timeouts
  TIMEOUT: 30000, // 30 segundos
  TIMEOUT_UPLOAD: 60000, // 1 minuto para subir archivos
  
  // Reintentos
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 segundo
  
  // Paginación
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;


// =============================================================================
// ESTADOS DEL SISTEMA
// =============================================================================
export const ESTADOS_USUARIO = {
  ACTIVO: 'ACTIVO',
  INACTIVO: 'INACTIVO',
  SUSPENDIDO: 'SUSPENDIDO',
  PENDIENTE: 'PENDIENTE',
} as const;

export const ESTADOS_SOLICITUD = {
  PENDIENTE: 'PENDIENTE',
  APROBADA: 'APROBADA',
  RECHAZADA: 'RECHAZADA',
  CANCELADA: 'CANCELADA',
} as const;

export const ESTADOS_TAREA = {
  PENDIENTE: 'PENDIENTE',
  EN_PROGRESO: 'EN_PROGRESO',
  COMPLETADA: 'COMPLETADA',
  CANCELADA: 'CANCELADA',
} as const;


// =============================================================================
// ETIQUETAS DE ESTADOS (para mostrar al usuario)
// =============================================================================
export const LABELS_ESTADOS_USUARIO = {
  [ESTADOS_USUARIO.ACTIVO]: 'Activo',
  [ESTADOS_USUARIO.INACTIVO]: 'Inactivo',
  [ESTADOS_USUARIO.SUSPENDIDO]: 'Suspendido',
  [ESTADOS_USUARIO.PENDIENTE]: 'Pendiente',
} as const;

export const LABELS_ESTADOS_SOLICITUD = {
  [ESTADOS_SOLICITUD.PENDIENTE]: 'Pendiente',
  [ESTADOS_SOLICITUD.APROBADA]: 'Aprobada',
  [ESTADOS_SOLICITUD.RECHAZADA]: 'Rechazada',
  [ESTADOS_SOLICITUD.CANCELADA]: 'Cancelada',
} as const;


// =============================================================================
// COLORES DE BADGES SEGÚN ESTADO
// =============================================================================
export const BADGE_COLORS_SOLICITUD = {
  [ESTADOS_SOLICITUD.PENDIENTE]: 'warning',
  [ESTADOS_SOLICITUD.APROBADA]: 'success',
  [ESTADOS_SOLICITUD.RECHAZADA]: 'error',
  [ESTADOS_SOLICITUD.CANCELADA]: 'default',
} as const;

export const BADGE_COLORS_USUARIO = {
  [ESTADOS_USUARIO.ACTIVO]: 'success',
  [ESTADOS_USUARIO.INACTIVO]: 'default',
  [ESTADOS_USUARIO.SUSPENDIDO]: 'error',
  [ESTADOS_USUARIO.PENDIENTE]: 'warning',
} as const;


// =============================================================================
// VALIDACIONES
// =============================================================================
export const VALIDACIONES = {
  // Longitudes
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128,
  MIN_NOMBRE_LENGTH: 2,
  MAX_NOMBRE_LENGTH: 100,
  MAX_EMAIL_LENGTH: 254,
  
  // Archivos
  MAX_FILE_SIZE_MB: 10,
  MAX_AVATAR_SIZE_MB: 2,
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif'],
  ALLOWED_DOCUMENT_TYPES: ['application/pdf', 'application/msword', 
                           'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  
  // Patrones regex
  EMAIL_PATTERN: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  TELEFONO_PATTERN: /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/,
} as const;


// =============================================================================
// CONFIGURACIÓN DE UI
// =============================================================================
export const UI_CONFIG = {
  // Notificaciones
  NOTIFICATION_DURATION: 5000, // 5 segundos
  ERROR_NOTIFICATION_DURATION: 7000, // 7 segundos
  
  // Tablas
  DEFAULT_ROWS_PER_PAGE: 10,
  ROWS_PER_PAGE_OPTIONS: [10, 20, 50, 100],
  
  // Debounce (para búsquedas)
  SEARCH_DEBOUNCE_MS: 500,
  
  // Animaciones
  ANIMATION_DURATION: 300,
} as const;


// =============================================================================
// MENSAJES DEL SISTEMA
// =============================================================================
export const MENSAJES = {
  // Éxito
  GUARDADO_EXITOSO: 'Guardado exitosamente',
  ELIMINADO_EXITOSO: 'Eliminado exitosamente',
  ACTUALIZADO_EXITOSO: 'Actualizado exitosamente',
  
  // Errores
  ERROR_GENERICO: 'Ocurrió un error. Por favor intente nuevamente.',
  ERROR_CONEXION: 'Error de conexión. Verifique su internet.',
  ERROR_AUTORIZACION: 'No tiene permisos para realizar esta acción.',
  ERROR_SESION_EXPIRADA: 'Su sesión ha expirado. Por favor inicie sesión nuevamente.',
  
  // Confirmaciones
  CONFIRMAR_ELIMINACION: '¿Está seguro de eliminar este registro?',
  CONFIRMAR_CAMBIOS: '¿Desea guardar los cambios?',
  CAMBIOS_NO_GUARDADOS: 'Tiene cambios sin guardar. ¿Desea salir?',
  
  // Validaciones
  CAMPO_REQUERIDO: 'Este campo es requerido',
  EMAIL_INVALIDO: 'Email inválido',
  PASSWORD_CORTA: 'La contraseña debe tener al menos 8 caracteres',
  FECHAS_INVALIDAS: 'El rango de fechas no es válido',
} as const;


// =============================================================================
// KEYS DE LOCAL STORAGE
// =============================================================================
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  ACTIVE_ROLE: 'active_role',
  LANGUAGE: 'language',
  THEME: 'theme',
  RECENT_SEARCHES: 'recent_searches',
} as const;


// =============================================================================
// FECHAS Y FORMATOS
// =============================================================================
export const FORMATO_FECHA = {
  CORTA: 'DD/MM/YYYY',
  LARGA: 'DD/MM/YYYY HH:mm',
  HORA: 'HH:mm',
  MES_ANIO: 'MM/YYYY',
  ISO: 'YYYY-MM-DD',
} as const;
