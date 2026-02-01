import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, Users, CheckCircle, Clock, TrendingUp, Calendar, ChevronRight } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import { serviciosAPI } from '../../services/serviciosAPI';
import apiClient from '../../services/apiClient';
import ActiveBanners from '../../components/layout/ActiveBanners';

const DashboardManager: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [estadisticas, setEstadisticas] = useState({
    miembros_equipo: 0,
    tareas_pendientes: 0,
    tareas_completadas: 0,
    solicitudes_pendientes: 0,
  });
  const [personalStats, setPersonalStats] = useState<any>(null);
  const [equipo, setEquipo] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [productivityData] = useState([]); // Datos de productividad (se pueden cargar de la API de KPIs en el futuro)

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      // 1. Obtener mi perfil para saber mi ID de empleado (Manager)
      const miPerfil = await serviciosAPI.empleados.obtenerMiPerfil();
      const managerId = miPerfil.id;

      // 2. Cargar datos reales en paralelo
      const [miEquipo, tareas, solicitudes, misEstadisticas] = await Promise.all([
        serviciosAPI.empleados.listarEmpleados({ manager_id: managerId }),
        serviciosAPI.tareas.listarTareas(),
        serviciosAPI.solicitudes.listarSolicitudes({ estado: 'PENDIENTE' }),
        apiClient.get('/api/hr/dashboard/employee-stats/').then(res => res.data)
      ]);

      setPersonalStats(misEstadisticas);

      // Filtrar tareas por estado real del backend
      const tareasPendientes = tareas.filter((t: any) =>
        ['PENDIENTE', 'REVISAR', 'TODO', 'IN_PROGRESS'].includes(t.estado)
      );

      const tareasCompletadas = tareas.filter((t: any) =>
        ['COMPLETADA', 'DONE', 'FINALIZADA'].includes(t.estado)
      );

      setEquipo(miEquipo);
      setEstadisticas({
        miembros_equipo: miEquipo.length,
        tareas_pendientes: tareasPendientes.length,
        tareas_completadas: tareasCompletadas.length,
        solicitudes_pendientes: solicitudes.length,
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
      titulo: t('managerDashboard.stats.team'),
      valor: estadisticas.miembros_equipo,
      icono: Users,
      color: 'from-blue-500 to-blue-600',
      descripcion: t('managerDashboard.stats.activeMembers'),
    },
    {
      titulo: t('managerDashboard.stats.pendingTasks'),
      valor: estadisticas.tareas_pendientes,
      icono: Clock,
      color: 'from-orange-500 to-orange-600',
      descripcion: t('managerDashboard.stats.toComplete'),
    },
    {
      titulo: t('managerDashboard.stats.completedTasks'),
      valor: estadisticas.tareas_completadas,
      icono: CheckCircle,
      color: 'from-green-500 to-green-600',
      descripcion: t('managerDashboard.stats.thisMonth'),
    },
    {
      titulo: t('managerDashboard.stats.requests'),
      valor: estadisticas.solicitudes_pendientes,
      icono: Clock,
      color: 'from-purple-500 to-purple-600',
      descripcion: t('managerDashboard.stats.toReview'),
    },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('managerDashboard.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {t('managerDashboard.subtitle')}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/manager/asistencia')}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Clock size={18} />
            <span>{t('managerDashboard.actions.registerAttendance')}</span>
          </button>
          <button
            onClick={() => navigate('/manager/solicitudes')}
            className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Calendar size={18} />
            <span>{t('managerDashboard.actions.requestLeave')}</span>
          </button>
        </div>
      </div>

      <ActiveBanners />

      {/* Horario Personal (Manager también es empleado) */}
      {personalStats?.horario && (
        <Card className="p-4 border-l-4 border-l-brand-600 bg-white dark:bg-slate-800 shadow-sm mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${personalStats.horario.estado_hoy === 'trabajando' ? 'bg-emerald-100 text-emerald-600' :
                  personalStats.horario.estado_hoy === 'descanso' ? 'bg-blue-100 text-blue-600' :
                    'bg-slate-100 text-slate-600'
                }`}>
                <Clock size={24} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  {personalStats.horario.nombre}
                  {personalStats.horario.estado_hoy === 'trabajando' && (
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  )}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {personalStats.horario.entrada && personalStats.horario.salida
                    ? `${personalStats.horario.entrada} - ${personalStats.horario.salida}`
                    : personalStats.horario.mensaje}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden md:block">
                <p className={`text-xs font-bold uppercase tracking-wider ${personalStats.horario.estado_hoy === 'trabajando' ? 'text-emerald-600' : 'text-slate-500'
                  }`}>
                  {personalStats.horario.estado_hoy === 'trabajando' ? t('employeeDashboard.charts.schedule.working') :
                    personalStats.horario.estado_hoy === 'descanso' ? t('employeeDashboard.charts.schedule.break') :
                      personalStats.horario.estado_hoy === 'finalizado' ? t('employeeDashboard.charts.schedule.finished') : t('employeeDashboard.charts.schedule.off')}
                </p>
                <p className="text-xs text-slate-400">{personalStats.horario.mensaje}</p>
              </div>
              <button
                onClick={() => navigate('/manager/asistencia')}
                className="text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-md transition-colors font-medium flex items-center gap-1"
              >
                {t('employeeDashboard.charts.schedule.viewFull')} <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </Card>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Tarjetas de Estadísticas */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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

        {/* ACCIONES RÁPIDAS */}
        <div className="lg:w-80">
          <Card className="h-full border-brand-200 dark:border-brand-800 bg-brand-50/50 dark:bg-brand-900/10 shadow-sm">
            <div className="p-4 h-full flex flex-col justify-center">
              <h4 className="text-xs font-bold text-brand-700 dark:text-brand-300 uppercase tracking-widest mb-4">{t('managerDashboard.quickActions.title')}</h4>
              <div className="grid grid-cols-1 gap-3">
                <button
                  onClick={() => navigate('/manager/proyectos')}
                  className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-100 dark:border-slate-700 transition-all text-left group"
                >
                  <div className="p-2 rounded-lg bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 group-hover:scale-110 transition-transform">
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{t('managerDashboard.quickActions.newProject')}</p>
                    <p className="text-xs text-slate-500">{t('managerDashboard.quickActions.planTeam')}</p>
                  </div>
                </button>
                <button
                  onClick={() => navigate('/manager/tareas')}
                  className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-100 dark:border-slate-700 transition-all text-left group"
                >
                  <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 group-hover:scale-110 transition-transform">
                    <CheckCircle size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{t('managerDashboard.quickActions.assignTask')}</p>
                    <p className="text-xs text-slate-500">{t('managerDashboard.quickActions.managePending')}</p>
                  </div>
                </button>
                <button
                  onClick={() => window.location.href = '/manager/soporte'}
                  className="text-xs text-center text-brand-600 hover:text-brand-700 dark:text-brand-400 font-medium underline-offset-4 hover:underline mt-2"
                >
                  {t('managerDashboard.quickActions.support')}
                </button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rendimiento del Equipo */}
        <Card title={t('managerDashboard.performance.title')}>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">{t('managerDashboard.performance.productivity')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">85%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full" style={{ width: '85%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">{t('managerDashboard.performance.attendance')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">92%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full" style={{ width: '92%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">{t('managerDashboard.performance.satisfaction')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">78%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full" style={{ width: '78%' }}></div>
              </div>
            </div>
          </div>
        </Card>

        {/* Actividad Reciente */}
        <Card title={t('managerDashboard.recentActivity.title')}>
          <div className="space-y-3">
            {equipo && equipo.length > 0 ? (
              equipo.map((item, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white text-xs font-bold">
                    {item.first_name ? item.first_name[0] : (item.username ? item.username[0] : 'U')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{t('managerDashboard.recentActivity.activeUser')}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.first_name || item.username} • {t('managerDashboard.recentActivity.online')}</p>
                  </div>
                </div>
              )).slice(0, 3)
            ) : (
              <div className="text-center py-8 text-slate-500 italic text-sm">
                {t('managerDashboard.recentActivity.empty')}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Gráfico de Productividad */}
      <Card title={t('managerDashboard.productivityChart.title')}>
        {productivityData && productivityData.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productivityData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="productivity" fill="#10B981" />
                <Bar dataKey="tasks" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 bg-slate-50 dark:bg-slate-800/50 rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700">
            <p className="text-slate-500 dark:text-slate-400">{t('managerDashboard.productivityChart.empty')}</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default DashboardManager;
