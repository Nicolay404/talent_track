import { UserRole } from '../types';

// Re-exportar UserRole para conveniencia
export { UserRole } from '../types';

// Mapeo de roles del backend a roles del frontend
export const ROLE_MAPPING: Record<string, UserRole> = {
  'superadmin': UserRole.SUPER_ADMIN,
  'admin_rrhh': UserRole.HR_ADMIN,
  'manager': UserRole.MANAGER,
  'empleado': UserRole.EMPLOYEE,
  'auditor': UserRole.AUDITOR,
};

// Labels legibles para roles
export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Administrador',
  [UserRole.HR_ADMIN]: 'Administrador de RRHH',
  [UserRole.MANAGER]: 'Manager / Líder',
  [UserRole.EMPLOYEE]: 'Empleado',
  [UserRole.AUDITOR]: 'Auditor',
};

// Descripciones de roles
export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Acceso total al sistema y gestión de empresas',
  [UserRole.HR_ADMIN]: 'Gestión de empleados, asistencia y procesos de RRHH',
  [UserRole.MANAGER]: 'Gestión de equipo y aprobación de solicitudes',
  [UserRole.EMPLOYEE]: 'Acceso a información personal y solicitudes',
  [UserRole.AUDITOR]: 'Revisión de logs y auditoría del sistema',
};

// Páginas disponibles por rol
export const ROLE_PAGES: Record<UserRole, string[]> = {
  [UserRole.SUPER_ADMIN]: [
    'dashboard',
    'companies',
    'system-config',
    'audit-logs',
    'settings',
  ],
  [UserRole.HR_ADMIN]: [
    'dashboard',
    'employees',
    'onboarding',
    'organization',
    'attendance',
    'requests',
    'performance',
    'documents',
    'reports',
  ],
  [UserRole.MANAGER]: [
    'dashboard',
    'team',
    'tasks',
    'approvals',
    'performance',
    'documents',
  ],
  [UserRole.EMPLOYEE]: [
    'dashboard',
    'attendance',
    'requests',
    'tasks',
    'performance',
    'documents',
  ],
  [UserRole.AUDITOR]: [
    'dashboard',
    'audit-logs',
    'reports',
    'documents',
  ],
};

// Rutas por defecto al iniciar sesión por rol
export const DEFAULT_ROUTES: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: '/superadmin/dashboard',
  [UserRole.HR_ADMIN]: '/rrhh/dashboard',
  [UserRole.MANAGER]: '/manager/dashboard',
  [UserRole.EMPLOYEE]: '/empleado/dashboard',
  [UserRole.AUDITOR]: '/auditor/dashboard',
};

// Prefijos de ruta por rol
export const ROUTE_PREFIXES: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: '/superadmin',
  [UserRole.HR_ADMIN]: '/rrhh',
  [UserRole.MANAGER]: '/manager',
  [UserRole.EMPLOYEE]: '/empleado',
  [UserRole.AUDITOR]: '/auditor',
};

// Convertir rol del backend al tipo UserRole
export function mapBackendRole(backendRole: string): UserRole | null {
  return ROLE_MAPPING[backendRole.toLowerCase()] || null;
}

// Verificar si un usuario tiene un rol específico
export function hasRole(userRoles: Array<{ nombre: string }>, role: UserRole): boolean {
  return userRoles.some(r => mapBackendRole(r.nombre) === role);
}

// Obtener el rol más alto de un usuario
export function getHighestRole(userRoles: Array<{ nombre: string }>): UserRole | null {
  const roleHierarchy = [
    UserRole.SUPER_ADMIN,
    UserRole.HR_ADMIN,
    UserRole.MANAGER,
    UserRole.EMPLOYEE,
    UserRole.AUDITOR,
  ];

  for (const role of roleHierarchy) {
    if (hasRole(userRoles, role)) {
      return role;
    }
  }

  return null;
}
