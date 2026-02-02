import React, { useState, useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import { AuthProvider } from './context/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useAuth } from './hooks/useAuth';
import { DashboardShell } from './components/layout/DashboardShell';
import { mapBackendRole, DEFAULT_ROUTES, UserRole } from './constants/roles';
import LogoLoader from './components/common/LogoLoader';

// Páginas SuperAdmin
import DashboardSuperAdmin from './pages/superadmin/DashboardSuperAdmin';
import EmpresasPage from './pages/superadmin/EmpresasPage';
import EmpresaDetallePage from './pages/superadmin/EmpresaDetallePage';
import ConfiguracionPage from './pages/superadmin/ConfiguracionPage';
import AuditoriaPage from './pages/superadmin/AuditoriaPage';
import RolesPermisosPage from './pages/superadmin/RolesPermisosPage';
import CatalogosPage from './pages/superadmin/CatalogosPage';
import AlertasPage from './pages/superadmin/AlertasPage';
import BannersPage from './pages/superadmin/BannersPage';
import SesionesPage from './pages/superadmin/SesionesPage';
import ConfiguracionAPIKeys from './pages/superadmin/ConfiguracionAPIKeys';

// Páginas HR Admin
import DashboardRRHH from './pages/rrhh/DashboardPage';
import EmpleadosPage from './pages/rrhh/EmpleadosPage';
import SucursalesPage from './pages/rrhh/SucursalesPage';
import TurnosPage from './pages/rrhh/TurnosPage';
import AsistenciaPage from './pages/rrhh/AsistenciaPage';
import SolicitudesPage from './pages/rrhh/SolicitudesPage';
import OnboardingPage from './pages/rrhh/OnboardingPage';
import OrganigramaPage from './pages/rrhh/OrganigramaPage';
import DesempenoRRHH from './pages/rrhh/DesempenoPage';
import DocumentosRRHH from './pages/rrhh/DocumentosPage';
import ReportesPage from './pages/rrhh/ReportesPage';
import DocumentosInstitucionalesPage from './pages/rrhh/DocumentosInstitucionalesPage';
import CumplimientoDocumentalPage from './pages/rrhh/CumplimientoDocumentalPage';
import KPIsRRHHPage from './pages/rrhh/KPIsPage';
import ContratosRRHHPage from './pages/rrhh/ContratosPage';

// Páginas Manager
import DashboardManager from './pages/manager/DashboardPage';
import EquipoPage from './pages/manager/EquipoPage';
import TareasPage from './pages/manager/TareasPage';
import ProyectosPage from './pages/manager/ProyectosPage';
import AprobacionesPage from './pages/manager/AprobacionesPage';
import DesempenoManager from './pages/manager/DesempenoPage';
import DocumentosManager from './pages/manager/DocumentosPage';
import KPIsPageManager from './pages/manager/KPIsPage';
import TeamAvailabilityPage from './pages/manager/TeamAvailabilityPage';
import EmpleadoDesempenoPage from './pages/manager/EmpleadoDesempenoPage';
import AlertsPage from './pages/manager/AlertsPage';
import TicketsPage from './pages/manager/TicketsPage';
import PuestosPage from './pages/manager/PuestosPage';

// Páginas Employee
import MiAsistenciaPage from './pages/employee/AttendancePage';
import MisSolicitudesPage from './pages/employee/RequestsPage';
import MisTareasPage from './pages/employee/TasksPage';
import DocumentosEmpleado from './pages/employee/DocumentsPage';
import PerfilEmpleado from './pages/employee/ProfilePage';
import DashboardEmployee from './pages/employee/DashboardPage';
import PerformancePage from './pages/employee/PerformancePage';

// Páginas Auditor
import DashboardAuditor from './pages/auditor/DashboardPage';
import LogsPage from './pages/auditor/LogsPage';
import ReportesSistemaPage from './pages/auditor/ReportesSistemaPage';
import DocumentosAuditor from './pages/auditor/DocumentosPage';
import KPIsInstitucionalesPage from './pages/auditor/KPIsInstitucionalesPage';
import InformesAuditoriaPage from './pages/auditor/InformesAuditoriaPage';

// Páginas compartidas
import PerfilPage from './pages/PerfilPage';
import PersonalPage from './pages/PersonalPage';

// Componente de Ruta Protegida
const RutaProtegida: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { tokenAcceso, usuario, cargando } = useAuth();
  
  // Si está cargando la información del usuario, mostrar LogoLoader
  if (cargando) {
    return <LogoLoader />;
  }
  
  // Si no hay token, redirigir al login
  if (!tokenAcceso) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Componente Principal de Dashboard
const DashboardPrincipal: React.FC = () => {
  const { usuario, cargando } = useAuth();
  const navegar = useNavigate();
  const [pestanaActiva, establecerPestanaActiva] = useState('dashboard');

  const rolUsuario = usuario?.roles?.[0]?.nombre
    ? mapBackendRole(usuario.roles[0].nombre)
    : null;

  useEffect(() => {
    // Solo redirigir si ya terminó de cargar y no hay rol
    if (!cargando && !rolUsuario) {
      navegar('/login');
    }
  }, [rolUsuario, cargando, navegar]);

  // Mostrar loading mientras se carga el usuario/rol
  if (cargando || !rolUsuario) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const manejarCambioPestana = (pestana: string) => {
    establecerPestanaActiva(pestana);
    
    // Navegar a la ruta correspondiente según el rol
    switch (rolUsuario) {
      case UserRole.SUPER_ADMIN:
        if (pestana === 'dashboard') navegar('/superadmin/dashboard');
        else if (pestana === 'companies') navegar('/superadmin/empresas');
        else if (pestana === 'system-config') navegar('/superadmin/configuracion');
        else if (pestana === 'audit') navegar('/superadmin/auditoria');
        else if (pestana === 'personal') navegar('/superadmin/personal');
        else if (pestana === 'roles') navegar('/superadmin/roles');
        else if (pestana === 'catalogs') navegar('/superadmin/catalogos');
        else if (pestana === 'alerts') navegar('/superadmin/alertas');
        else if (pestana === 'banners') navegar('/superadmin/banners');
        else if (pestana === 'sessions') navegar('/superadmin/sesiones');
        else if (pestana === 'profile') navegar('/perfil');
        break;
        
      case UserRole.HR_ADMIN:
        if (pestana === 'dashboard') navegar('/rrhh/dashboard');
        else if (pestana === 'employees') navegar('/rrhh/empleados');
        else if (pestana === 'puestos') navegar('/rrhh/puestos');
        else if (pestana === 'sucursales') navegar('/rrhh/sucursales');
        else if (pestana === 'turnos') navegar('/rrhh/turnos');
        else if (pestana === 'onboarding') navegar('/rrhh/onboarding');
        else if (pestana === 'organization') navegar('/rrhh/organigrama');
        else if (pestana === 'attendance') navegar('/rrhh/asistencia');
        else if (pestana === 'requests') navegar('/rrhh/solicitudes');
        else if (pestana === 'performance') navegar('/rrhh/desempeno');
        else if (pestana === 'kpis') navegar('/rrhh/kpis');
        else if (pestana === 'contracts') navegar('/rrhh/contratos');
        else if (pestana === 'documents') navegar('/rrhh/documentos');
        else if (pestana === 'institutional-docs') navegar('/rrhh/documentos-institucionales');
        else if (pestana === 'compliance') navegar('/rrhh/cumplimiento-documental');
        else if (pestana === 'reports') navegar('/rrhh/reportes');
        else if (pestana === 'profile') navegar('/perfil');
        break;
        
      case UserRole.MANAGER:
        if (pestana === 'dashboard') navegar('/manager/dashboard');
        else if (pestana === 'attendance') navegar('/manager/asistencia');
        else if (pestana === 'availability') navegar('/manager/availability');
        else if (pestana === 'requests') navegar('/manager/solicitudes');
        else if (pestana === 'team') navegar('/manager/equipo');
        else if (pestana === 'tickets') navegar('/manager/tickets');
        else if (pestana === 'tasks') navegar('/manager/tareas');
        else if (pestana === 'proyectos') navegar('/manager/proyectos');
        else if (pestana === 'approvals') navegar('/manager/aprobaciones');
        else if (pestana === 'puestos') navegar('/manager/puestos');
        else if (pestana === 'kpis') navegar('/manager/kpis');
        else if (pestana === 'performance') navegar('/manager/desempeno');
        else if (pestana === 'documents') navegar('/manager/documentos');
        else if (pestana === 'alerts') navegar('/manager/alertas');
        else if (pestana === 'profile') navegar('/perfil');
        break;
        
      case UserRole.EMPLOYEE:
        if (pestana === 'dashboard') navegar('/empleado/dashboard');
        else if (pestana === 'attendance') navegar('/empleado/asistencia');
        else if (pestana === 'requests') navegar('/empleado/solicitudes');
        else if (pestana === 'tasks') navegar('/empleado/tareas');
        else if (pestana === 'performance') navegar('/empleado/desempeno');
        else if (pestana === 'documents') navegar('/empleado/documentos');
        else if (pestana === 'profile') navegar('/perfil');
        break;
        
      case UserRole.AUDITOR:
        if (pestana === 'dashboard') navegar('/auditor/dashboard');
        else if (pestana === 'logs') navegar('/auditor/logs');
        else if (pestana === 'reports') navegar('/auditor/reportes');
        else if (pestana === 'documents') navegar('/auditor/documentos');
        else if (pestana === 'kpis') navegar('/auditor/kpis');
        else if (pestana === 'audit-reports') navegar('/auditor/informes');
        else if (pestana === 'profile') navegar('/perfil');
        break;
    }
  };

  return (
    <DashboardShell
      pestanaActiva={pestanaActiva}
      alCambiarPestana={manejarCambioPestana}
    >
      <Routes>
        {/* Rutas SuperAdmin */}
        {rolUsuario === UserRole.SUPER_ADMIN && (
          <>
            <Route path="/superadmin/dashboard" element={<DashboardSuperAdmin />} />
            <Route path="/superadmin" element={<Navigate to="/superadmin/dashboard" replace />} />
            <Route path="/superadmin/empresas" element={<EmpresasPage />} />
            <Route path="/superadmin/empresas/:id" element={<EmpresaDetallePage />} />
            <Route path="/superadmin/configuracion" element={<ConfiguracionPage />} />
            <Route path="/superadmin/auditoria" element={<AuditoriaPage />} />
            <Route path="/superadmin/personal" element={<PersonalPage />} />
            <Route path="/superadmin/roles" element={<RolesPermisosPage />} />
            <Route path="/superadmin/catalogos" element={<CatalogosPage />} />
            <Route path="/superadmin/alertas" element={<AlertasPage />} />
            <Route path="/superadmin/banners" element={<BannersPage />} />
            <Route path="/superadmin/sesiones" element={<SesionesPage />} />
            <Route path="/configuracion/api-keys" element={<ConfiguracionAPIKeys />} />
          </>
        )}

        {/* Rutas HR Admin */}
        {rolUsuario === UserRole.HR_ADMIN && (
          <>
            <Route path="/rrhh/dashboard" element={<DashboardRRHH />} />
            <Route path="/rrhh" element={<Navigate to="/rrhh/dashboard" replace />} />
            <Route path="/rrhh/empleados" element={<EmpleadosPage />} />
            <Route path="/rrhh/puestos" element={<PuestosPage />} />
            <Route path="/rrhh/sucursales" element={<SucursalesPage />} />
            <Route path="/rrhh/turnos" element={<TurnosPage />} />
            <Route path="/rrhh/onboarding" element={<OnboardingPage />} />
            <Route path="/rrhh/organigrama" element={<OrganigramaPage />} />
            <Route path="/rrhh/asistencia" element={<AsistenciaPage />} />
            <Route path="/rrhh/solicitudes" element={<SolicitudesPage />} />
            <Route path="/rrhh/desempeno" element={<DesempenoRRHH />} />
            <Route path="/rrhh/kpis" element={<KPIsRRHHPage />} />
            <Route path="/rrhh/documentos" element={<DocumentosRRHH />} />
            <Route path="/rrhh/documentos-institucionales" element={<DocumentosInstitucionalesPage />} />
            <Route path="/rrhh/cumplimiento-documental" element={<CumplimientoDocumentalPage />} />
            <Route path="/rrhh/reportes" element={<ReportesPage />} />
            <Route path="/rrhh/contratos" element={<ContratosRRHHPage />} />
          </>
        )}

        {/* Rutas Manager */}
        {rolUsuario === UserRole.MANAGER && (
          <>
            <Route path="/manager/dashboard" element={<DashboardManager />} />
            <Route path="/manager" element={<Navigate to="/manager/dashboard" replace />} />
            <Route path="/manager/equipo" element={<EquipoPage />} />
            <Route path="/manager/asistencia" element={<MiAsistenciaPage />} />
            <Route path="/manager/solicitudes" element={<MisSolicitudesPage />} />
            <Route path="/manager/tareas" element={<TareasPage />} />
            <Route path="/manager/proyectos" element={<ProyectosPage />} />
            <Route path="/manager/tickets" element={<TicketsPage />} />
            <Route path="/manager/aprobaciones" element={<AprobacionesPage />} />
            <Route path="/manager/desempeno" element={<DesempenoManager />} />
            <Route path="/manager/availability" element={<TeamAvailabilityPage />} />
            <Route path="/manager/empleado/:id/desempeno" element={<EmpleadoDesempenoPage />} />
            <Route path="/manager/kpis" element={<KPIsPageManager />} />
            <Route path="/manager/documentos" element={<DocumentosManager />} />
            <Route path="/manager/alertas" element={<AlertsPage />} />
            <Route path="/manager/puestos" element={<PuestosPage />} />
          </>
        )}

        {/* Rutas Employee */}
        {rolUsuario === UserRole.EMPLOYEE && (
          <>
            <Route path="/empleado/dashboard" element={<DashboardEmployee />} />
            <Route path="/empleado" element={<Navigate to="/empleado/dashboard" replace />} />
            <Route path="/empleado/asistencia" element={<MiAsistenciaPage />} />
            <Route path="/empleado/solicitudes" element={<MisSolicitudesPage />} />
            <Route path="/empleado/tareas" element={<MisTareasPage />} />
            <Route path="/empleado/desempeno" element={<PerformancePage />} />
            <Route path="/empleado/documentos" element={<DocumentosEmpleado />} />
            <Route path="/empleado/perfil" element={<PerfilEmpleado />} />
          </>
        )}

        {/* Rutas Auditor */}
        {rolUsuario === UserRole.AUDITOR && (
          <>
            <Route path="/auditor/dashboard" element={<DashboardAuditor />} />
            <Route path="/auditor" element={<Navigate to="/auditor/dashboard" replace />} />
            <Route path="/auditor/logs" element={<LogsPage />} />
            <Route path="/auditor/reportes" element={<ReportesSistemaPage />} />
            <Route path="/auditor/documentos" element={<DocumentosAuditor />} />
            <Route path="/auditor/kpis" element={<KPIsInstitucionalesPage />} />
            <Route path="/auditor/informes" element={<InformesAuditoriaPage />} />
          </>
        )}

        {/* Ruta de Perfil (común para todos) */}
        <Route path="/perfil" element={<PerfilPage />} />
        
        {/* Redireccionar a la ruta por defecto del rol */}
        <Route path="*" element={<Navigate to={rolUsuario ? DEFAULT_ROUTES[rolUsuario] : '/login'} replace />} />
      </Routes>
    </DashboardShell>
  );
};

// Rutas Principales de la Aplicación
const RutasAplicacion: React.FC = () => {
  const { tokenAcceso, usuario } = useAuth();

  // Determinar ruta inicial basada en el rol
  const obtenerRutaInicial = () => {
    if (!tokenAcceso || !usuario) return '/login';
    
    const rolUsuario = usuario.roles?.[0]?.nombre
      ? mapBackendRole(usuario.roles[0].nombre)
      : null;
    
    return rolUsuario ? DEFAULT_ROUTES[rolUsuario] : '/login';
  };

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />
      <Route
        path="/*"
        element={
          <RutaProtegida>
            <DashboardPrincipal />
          </RutaProtegida>
        }
      />
      <Route path="/" element={<Navigate to={obtenerRutaInicial()} replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <RutasAplicacion />
      <ToastContainer position="bottom-right" theme="colored" />
    </AuthProvider>
  );
};

export default App;
