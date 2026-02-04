// Tipos de roles de usuario
export enum UserRole {
  SUPER_ADMIN = 'superadmin',
  HR_ADMIN = 'admin_rrhh',
  MANAGER = 'manager',
  EMPLOYEE = 'empleado',
  AUDITOR = 'auditor',
}

// Estados de solicitudes
export enum RequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

// Estados de asistencia
export enum AttendanceStatus {
  ON_TIME = 'ON_TIME',
  LATE = 'LATE',
  ABSENT = 'ABSENT',
  HALF_DAY = 'HALF_DAY',
}

// Estados de usuario
export type UserStatus = 'Active' | 'Onboarding' | 'Suspended' | 'Terminated';

// Interfaz para usuario
export interface User {
  id: string;
  email: string;
  username?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  fecha_contratacion?: string;
  salario?: number;
  empresa?: string | null;
  empresa_id?: string | null;
  empresa_nombre?: string | null;
  empleado_id?: string | null;
  avatar?: string;
  position?: string;
  department?: string;
  managerId?: string;
  status?: UserStatus;
  phone?: string;
  location?: string;
  joinDate?: string;
  roles: UserRoleInfo[];
  mfa_habilitado?: boolean;
  estado?: string;
  ultimo_acceso?: string;
  creado_el?: string;
  is_active?: boolean;
  is_staff?: boolean;
}

// Información de rol de usuario
export interface UserRoleInfo {
  id: number;
  nombre: string;
  empresa?: string | null;
}

// Empresa
export interface Company {
  id: string;
  name: string;
  razon_social?: string;
  nombre_comercial?: string;
  logo?: string;
  logo_url?: string;
  employeesCount?: number;
  adminsCount?: number;
  auditorsCount?: number;
  ruc?: string;
  pais?: string;
  moneda?: string;
  direccion?: string;
  telefono?: string;
  email?: string;
  plan?: string;
  estado?: string;
  creada_el?: string;
  configuracion?: Record<string, any>;
}

// Detalle de empresa con estadísticas reales
export interface CompanyAdminSummary {
  id: string;
  nombre_completo: string;
  email: string;
  estado: string;
  ultimo_acceso: string | null;
}

export interface CompanyDetail extends Company {
  total_empleados?: number;
  total_admins?: number;
  administradores?: CompanyAdminSummary[];
}

// Registro de asistencia
export interface AttendanceRecord {
  id: string;
  user: string;
  userId?: string;
  userName?: string;
  fecha: string;
  date?: string;
  hora_entrada: string;
  checkIn?: string | null;
  hora_salida?: string | null;
  checkOut?: string | null;
  status?: AttendanceStatus;
  location?: string;
  notes?: string;
  empleado_nombre?: string;
  email?: string;
}

// Solicitud de permiso/vacaciones
export interface LeaveRequest {
  id: string;
  user: string;
  userId?: string;
  userName?: string;
  tipo_solicitud?: string;
  type?: 'Vacation' | 'Sick' | 'Personal' | 'Other';
  fecha_solicitud: string;
  fecha_inicio: string;
  fecha_fin: string;
  startDate?: string;
  endDate?: string;
  dias_solicitados?: number;
  estado?: 'pendiente' | 'aprobado' | 'rechazado';
  status?: RequestStatus;
  razon?: string;
  reason?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  comentarios_gestion?: string;
}

// KPI - Indicador de desempeño
export interface KPI {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  status: 'Green' | 'Yellow' | 'Red';
  period?: string;
  userId?: string;
  departmentId?: string;
}

// Notificación
export interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'info' | 'alert' | 'success' | 'warning';
  userId: string;
}

// Tarea
export interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo: string;
  assignedToName?: string;
  assignedBy?: string;
  dueDate: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled' | 'pendiente' | 'en_progreso' | 'completada';
  priority: 'Low' | 'Medium' | 'High' | 'baja' | 'media' | 'alta';
  createdAt?: string;
  completedAt?: string;
  proyecto?: string;
}

// Proyecto
export interface Proyecto {
  id: string;
  nombre: string;
  descripcion?: string;
  fecha_inicio: string;
  fecha_fin?: string;
  estado: 'PLANIFICADO' | 'EN_CURSO' | 'FINALIZADO';
  empresa: string;
  lider?: string;
  miembros?: string[];
  created_at?: string;
  updated_at?: string;
}

// Documento
export interface Document {
  id: string;
  title: string;
  category: 'Policy' | 'Contract' | 'Manual' | 'Legal' | 'Other';
  uploadDate: string;
  size: string;
  uploadedBy?: string;
  url?: string;
  description?: string;
}

// Configuración del sistema
export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  description?: string;
  category?: string;
}

// Sesión de auditoría
export interface AuditLog {
  id: string;
  userId: string;
  userName?: string;
  action: string;
  entity: string;
  entityId?: string;
  timestamp: string;
  ipAddress?: string;
  details?: Record<string, any>;
}

// Evaluación de desempeño
export interface PerformanceReview {
  id: string;
  employeeId: string;
  employeeName?: string;
  reviewerId: string;
  reviewerName?: string;
  period: string;
  score: number;
  feedback: string;
  status: 'Draft' | 'Submitted' | 'Approved';
  createdAt: string;
  updatedAt?: string;
}

// Proceso de onboarding
export interface OnboardingProcess {
  id: string;
  employeeId: string;
  employeeName?: string;
  startDate: string;
  expectedEndDate: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  progress: number;
  tasks: OnboardingTask[];
}

// Tarea de onboarding
export interface OnboardingTask {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  completedAt?: string;
  order: number;
}

// Estadísticas del dashboard
export interface DashboardStats {
  totalEmployees: number;
  attendanceRate: number;
  pendingRequests: number;
  turnoverRate: number;
  trends?: {
    employees?: number;
    attendance?: number;
    requests?: number;
    turnover?: number;
  };
}

// Datos de gráficos
export interface ChartData {
  name: string;
  value: number;
  [key: string]: string | number;
}

// Empleado
export interface Employee {
  id: string | number;
  nombres: string;
  apellidos: string;
  email: string;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  fecha_contratacion: string;
  salario?: number;
  departamento_id?: string;
  puesto?: number;
  puesto_id?: number;
  puesto_data?: any;
  estado: 'ACTIVO' | 'INACTIVO' | 'BAJA' | 'activo' | 'suspendido' | 'baja';
  documento?: string;
  codigo_empleado?: string;
  turnos?: number[];
  empresa_id?: string;
  creada_el?: string;
  manager?: string | number;
  roles?: string[];
  foto_url?: string;
}

// Puesto
export interface Puesto {
  id: number;
  nombre: string;
  descripcion?: string;
  empresa_id?: string;
  estado?: 'ACTIVO' | 'INACTIVO';
}

// Sucursal
export interface Sucursal {
  id: string;
  empresa_id: string;
  nombre: string;
  tipo: 'SEDE' | 'AREA' | 'DEPARTAMENTO';
  ubicacion?: string;
  latitud?: number;
  longitud?: number;
  radio_permitido?: number;
  estado: 'ACTIVO' | 'INACTIVO' | 'ELIMINADO';
  creada_el: string;
  sucursal_padre?: string | null;
}
