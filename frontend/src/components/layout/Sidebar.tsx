import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Clock,
  CalendarRange,
  BarChart3,
  Building2,
  Settings,
  FileText,
  ShieldCheck,
  LogOut,
  CheckCircle,
  Network,
  Files,
  UserPlus,
  Sliders,
  Shield,
  BookOpen,
  AlertTriangle,
  Monitor,
  Target,
  FileSignature,
  ChevronLeft,
  ChevronRight,
  Briefcase,
} from 'lucide-react';
import { UserRole } from '../../types';
// import Logo from '../ui/Logo'; // Descomenta para usar componente Logo personalizado

interface PropiedadesSidebar {
  rol: UserRole;
  pestanaActiva: string;
  alCambiarPestana: (pestana: string) => void;
  alCerrarSesion: () => void;
  alCerrarMovil?: () => void;
}

interface ItemMenu {
  id: string;
  etiqueta: string;
  icono: React.ElementType;
}

const Sidebar: React.FC<PropiedadesSidebar> = ({
  rol,
  pestanaActiva,
  alCambiarPestana,
  alCerrarSesion,
  alCerrarMovil,
}) => {
  const [colapsado, setColapsado] = useState(false);

  const obtenerItemsMenu = (): ItemMenu[] => {
    const comunes: ItemMenu[] = [
      { id: 'dashboard', etiqueta: 'Panel Principal', icono: LayoutDashboard },
    ];

    const menuPorRol: Record<UserRole, ItemMenu[]> = {
      [UserRole.SUPER_ADMIN]: [
        { id: 'companies', etiqueta: 'Empresas', icono: Building2 },
        { id: 'roles', etiqueta: 'Roles y Permisos', icono: Shield },
        { id: 'catalogs', etiqueta: 'Catálogos', icono: BookOpen },
        { id: 'alerts', etiqueta: 'Alertas', icono: AlertTriangle },
        { id: 'sessions', etiqueta: 'Sesiones', icono: Monitor },
        { id: 'banners', etiqueta: 'Banners', icono: Monitor },
        { id: 'system-config', etiqueta: 'Config. Sistema', icono: Sliders },
        { id: 'audit', etiqueta: 'Auditoría Global', icono: ShieldCheck },
        { id: 'personal', etiqueta: 'Usuarios', icono: Users },
      ],
      [UserRole.HR_ADMIN]: [
        { id: 'employees', etiqueta: 'Empleados', icono: Users },
        { id: 'puestos', etiqueta: 'Estructura / Cargos', icono: Briefcase },
        { id: 'sucursales', etiqueta: 'Sucursales', icono: Building2 },
        { id: 'turnos', etiqueta: 'Turnos y Horarios', icono: Clock },
        { id: 'onboarding', etiqueta: 'Onboarding', icono: UserPlus },
        { id: 'organization', etiqueta: 'Organigrama', icono: Network },
        { id: 'attendance', etiqueta: 'Asistencia', icono: Clock },
        { id: 'requests', etiqueta: 'Solicitudes', icono: CalendarRange },
        { id: 'performance', etiqueta: 'Desempeño', icono: BarChart3 },
        { id: 'kpis', etiqueta: 'KPIs del Equipo', icono: Target },
        { id: 'contracts', etiqueta: 'Contratos', icono: FileSignature },
        { id: 'documents', etiqueta: 'Documentos', icono: Files },
        { id: 'institutional-docs', etiqueta: 'Docs. Institucionales', icono: Files },
        { id: 'compliance', etiqueta: 'Cumplimiento', icono: ShieldCheck },
        { id: 'reports', etiqueta: 'Reportes', icono: FileText },
      ],
      [UserRole.MANAGER]: [
        { id: 'attendance', etiqueta: 'Mi Asistencia', icono: Clock },
        { id: 'availability', etiqueta: 'Asistencia Equipo', icono: CalendarRange },
        { id: 'requests', etiqueta: 'Mis Permisos', icono: CalendarRange },
        { id: 'team', etiqueta: 'Mi Equipo', icono: Users },
        { id: 'proyectos', etiqueta: 'Proyectos', icono: Files },
        { id: 'tasks', etiqueta: 'Tareas de Equipo', icono: CheckCircle },
        { id: 'tickets', etiqueta: 'Soporte', icono: FileText },
        { id: 'puestos', etiqueta: 'Estructura / Cargos', icono: Briefcase },
        { id: 'approvals', etiqueta: 'Aprobaciones', icono: CheckCircle },
        { id: 'performance', etiqueta: 'Evaluaciones', icono: BarChart3 },
        { id: 'kpis', etiqueta: 'KPIs', icono: Target },
        { id: 'documents', etiqueta: 'Documentos', icono: Files },
      ],
      [UserRole.EMPLOYEE]: [
        { id: 'attendance', etiqueta: 'Mi Asistencia', icono: Clock },
        { id: 'requests', etiqueta: 'Mis Permisos', icono: CalendarRange },
        { id: 'tasks', etiqueta: 'Mis Tareas', icono: CheckCircle },
        { id: 'performance', etiqueta: 'Mis KPIs', icono: BarChart3 },
        { id: 'documents', etiqueta: 'Documentos', icono: Files },
      ],
      [UserRole.AUDITOR]: [
        { id: 'logs', etiqueta: 'Logs de Auditoría', icono: FileText },
        { id: 'reports', etiqueta: 'Reportes Sistema', icono: BarChart3 },
        { id: 'kpis', etiqueta: 'KPIs Institucionales', icono: Target },
        { id: 'audit-reports', etiqueta: 'Informes Auditoría', icono: Files },
        { id: 'documents', etiqueta: 'Revisión Políticas', icono: Files },
      ],
    };

    return [...comunes, ...(menuPorRol[rol] || [])];
  };

  const manejarCambioPestana = (pestana: string) => {
    alCambiarPestana(pestana);
    if (alCerrarMovil) {
      alCerrarMovil();
    }
  };

  return (
    <aside className={`flex flex-col transition-all duration-300 ${colapsado ? 'w-20' : 'w-64'} bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-screen`}>
      {/* Logo */}
      <div className={`p-4 md:p-6 flex items-center ${colapsado ? 'justify-center' : 'justify-between'} gap-3 border-b border-slate-200 dark:border-slate-800`}>
        {/* Logo dinámico */}
        {!colapsado ? (
          <img 
            src="/src/assets/talenTrackLogo_SVG.svg" 
            alt="TalentTrack Logo" 
            className="hidden md:block h-8 w-auto"
          />
        ) : (
          <img 
            src="/src/assets/talentrack_small.svg" 
            alt="TT" 
            className="hidden md:block h-8 w-auto"
          />
        )}
        
        {/* Logo pequeño para mobile */}
        <img 
          src="/src/assets/talentrack_small.svg" 
          alt="TalentTrack" 
          className="md:hidden h-10 w-auto"
        />

        {/* Botón de Colapso */}
        <button
          onClick={() => setColapsado(!colapsado)}
          className="hidden md:flex items-center justify-center p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
        >
          {colapsado ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 md:px-4 py-4 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
        {obtenerItemsMenu().map((item) => (
          <button
            key={item.id}
            onClick={() => manejarCambioPestana(item.id)}
            className={`w-full flex items-center ${colapsado ? 'justify-center' : 'gap-3 px-3 md:px-4'} py-3 text-sm font-medium rounded-lg transition-all active:scale-95 ${
              pestanaActiva === item.id
                ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 active:bg-slate-100 dark:active:bg-slate-700'
            }`}
          >
            <item.icono
              size={20}
              className={
                pestanaActiva === item.id
                  ? 'text-brand-600 dark:text-brand-400 flex-shrink-0'
                  : 'text-slate-500 flex-shrink-0'
              }
            />
            {!colapsado && <span className="truncate">{item.etiqueta}</span>}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 md:p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <button
          onClick={() => manejarCambioPestana('profile')}
          className={`w-full flex items-center ${colapsado ? 'justify-center' : 'gap-3 px-3 md:px-4'} py-3 text-sm font-medium rounded-lg transition-all active:scale-95 ${
            pestanaActiva === 'profile'
              ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Settings
            size={20}
            className={
              pestanaActiva === 'profile'
                ? 'text-brand-600 dark:text-brand-400 flex-shrink-0'
                : 'text-slate-500 flex-shrink-0'
            }
          />
          {!colapsado && <span className="truncate">Mi Perfil</span>}
        </button>

        <button
          onClick={alCerrarSesion}
          className={`w-full flex items-center ${colapsado ? 'justify-center' : 'gap-3 px-3 md:px-4'} py-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-all active:scale-95`}
        >
          <LogOut size={20} className="flex-shrink-0" />
          {!colapsado && <span className="truncate">Cerrar Sesión</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
