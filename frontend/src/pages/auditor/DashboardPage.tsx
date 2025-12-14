import React, { useState, useEffect } from 'react';
import { FileText, AlertTriangle, Shield, Activity, Eye, CheckCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { serviciosAPI } from '../../services/serviciosAPI';

const DashboardAuditor: React.FC = () => {
  const { usuario } = useAuth();
  const [estadisticas, setEstadisticas] = useState({
    total_logs: 0,
    logs_recientes: 0,
    alertas_criticas: 0,
    usuarios_activos: 0,
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [usuarios, logs] = await Promise.all([
        serviciosAPI.usuarios.listarUsuarios(),
        serviciosAPI.auditoria.obtenerLogs(),
      ]);

      const logsRecientes = logs.filter((log: any) => {
        const fechaLog = new Date(log.fecha_hora);
        const hace24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
        return fechaLog >= hace24h;
      }).length;

      const usuariosActivos = usuarios.filter((u: any) => u.is_active).length;

      setEstadisticas({
        total_logs: logs.length,
        logs_recientes: logsRecientes,
        alertas_criticas: 3,
        usuarios_activos: usuariosActivos,
      });
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const tarjetasEstadisticas = [
    {
      titulo: 'Total de Logs',
      valor: estadisticas.total_logs,
      icono: FileText,
      color: 'from-blue-500 to-blue-600',
      descripcion: 'Registros totales',
    },
    {
      titulo: 'Actividad Reciente',
      valor: estadisticas.logs_recientes,
      icono: Activity,
      color: 'from-green-500 to-green-600',
      descripcion: 'Últimas 24 horas',
    },
    {
      titulo: 'Alertas Críticas',
      valor: estadisticas.alertas_criticas,
      icono: AlertTriangle,
      color: 'from-red-500 to-red-600',
      descripcion: 'Requieren atención',
    },
    {
      titulo: 'Usuarios Activos',
      valor: estadisticas.usuarios_activos,
      icono: Shield,
      color: 'from-purple-500 to-purple-600',
      descripcion: 'En el sistema',
    },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard de Auditoría</h2>
        <p className="text-slate-500 dark:text-slate-400">
          Monitoreo y análisis del sistema - {usuario?.username}
        </p>
      </div>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {tarjetasEstadisticas.map((tarjeta, index) => {
          const Icono = tarjeta.icono;
          return (
            <Card key={index} className="relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${tarjeta.color} opacity-10 rounded-full -mr-16 -mt-16`}></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-lg bg-gradient-to-br ${tarjeta.color}`}>
                    <Icono size={24} className="text-white" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                  {tarjeta.valor}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{tarjeta.titulo}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{tarjeta.descripcion}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alertas Críticas */}
        <Card title="Alertas Críticas">
          <div className="space-y-3">
            {[
              { tipo: 'Acceso no autorizado', usuario: 'usuario@example.com', tiempo: 'Hace 2 horas', severidad: 'alta' },
              { tipo: 'Cambio de configuración', usuario: 'admin@talenttrack.com', tiempo: 'Hace 5 horas', severidad: 'media' },
              { tipo: 'Intento de acceso fallido', usuario: 'test@example.com', tiempo: 'Hace 8 horas', severidad: 'baja' },
            ].map((alerta, index) => (
              <div key={index} className="flex items-start p-3 rounded-lg bg-slate-50 dark:bg-slate-800 border-l-4 border-red-500">
                <AlertTriangle size={20} className="text-red-500 mr-3 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{alerta.tipo}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Usuario: {alerta.usuario}
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">{alerta.tiempo}</p>
                </div>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                  alerta.severidad === 'alta' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                  alerta.severidad === 'media' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                  'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                }`}>
                  {alerta.severidad}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Actividad por Módulo */}
        <Card title="Actividad por Módulo">
          <div className="space-y-4">
            {[
              { modulo: 'Usuarios', actividad: 45, color: 'from-blue-500 to-blue-600' },
              { modulo: 'Empleados', actividad: 78, color: 'from-green-500 to-green-600' },
              { modulo: 'Asistencia', actividad: 62, color: 'from-purple-500 to-purple-600' },
              { modulo: 'Solicitudes', actividad: 34, color: 'from-orange-500 to-orange-600' },
            ].map((item, index) => (
              <div key={index}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-600 dark:text-slate-400">{item.modulo}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{item.actividad} acciones</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                  <div 
                    className={`bg-gradient-to-r ${item.color} h-2 rounded-full transition-all duration-300`}
                    style={{ width: `${(item.actividad / 100) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Eventos Recientes */}
      <Card title="Eventos Recientes del Sistema">
        <div className="space-y-3">
          {[
            { accion: 'Creación de usuario', usuario: 'rrhh@talenttrack.com', detalle: 'Nuevo empleado registrado', tiempo: '10:30 AM', icono: CheckCircle, color: 'text-green-500' },
            { accion: 'Modificación de perfil', usuario: 'manager@talenttrack.com', detalle: 'Actualización de datos personales', tiempo: '11:15 AM', icono: Eye, color: 'text-blue-500' },
            { accion: 'Inicio de sesión', usuario: 'admin@talenttrack.com', detalle: 'Acceso al panel de administración', tiempo: '12:00 PM', icono: Shield, color: 'text-purple-500' },
            { accion: 'Intento fallido', usuario: 'unknown@example.com', detalle: 'Credenciales incorrectas', tiempo: '12:45 PM', icono: AlertTriangle, color: 'text-red-500' },
          ].map((evento, index) => {
            const Icono = evento.icono;
            return (
              <div key={index} className="flex items-start p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                <div className={`p-2 rounded-lg ${evento.color} bg-opacity-10 mr-4`}>
                  <Icono size={20} className={evento.color} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{evento.accion}</p>
                    <span className="text-xs text-slate-400">{evento.tiempo}</span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{evento.usuario}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">{evento.detalle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Estado del Sistema */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card title="Seguridad">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <Shield size={32} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400 mb-1">Óptima</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Sin incidentes críticos</p>
          </div>
        </Card>

        <Card title="Rendimiento">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <Activity size={32} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mb-1">Normal</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Tiempos de respuesta óptimos</p>
          </div>
        </Card>

        <Card title="Disponibilidad">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
              <CheckCircle size={32} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mb-1">99.9%</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Últimos 30 días</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardAuditor;
