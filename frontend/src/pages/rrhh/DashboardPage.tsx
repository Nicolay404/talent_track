import React, { useState, useEffect } from 'react';
import { Users, UserCheck, UserX, TrendingUp, Clock, Calendar, AlertCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import dashboardService, { RRHHDashboardStats } from '../../services/dashboard.service';
import { employeeService } from '../../services/employee.service';
import ActiveBanners from '../../components/layout/ActiveBanners';
import AttendanceChart from '../../components/dashboard/AttendanceChart';
import { useTranslation } from 'react-i18next';

const DashboardRRHH: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [estadisticas, setEstadisticas] = useState<RRHHDashboardStats | null>(null);
  const [cumpleanos, setCumpleanos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [stats, births] = await Promise.all([
        dashboardService.getStats(),
        employeeService.getProximosCumpleanos()
      ]);
      setEstadisticas(stats);
      setCumpleanos(births);
    } catch (error) {
      console.error('Error al cargar datos del dashboard:', error);
    } finally {
      setCargando(false);
    }
  };

  const formatearFechaCumple = (fechaStr: string) => {
    if (!fechaStr) return '';
    try {
      const [anio, mes, dia] = fechaStr.split('-');
      const date = new Date(parseInt(anio), parseInt(mes) - 1, parseInt(dia));
      return new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' }).format(date);
    } catch (e) {
      return fechaStr;
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  const tarjetasEstadisticas = [
    {
      titulo: t('rrhhDashboard.stats.totalEmployees'),
      valor: estadisticas?.total_empleados || 0,
      icono: Users,
      color: 'from-blue-500 to-blue-600',
    },
    {
      titulo: t('rrhhDashboard.stats.activeOnboarding'),
      valor: estadisticas?.onboarding_activos || 0,
      icono: UserCheck,
      color: 'from-green-500 to-green-600',
    },
    {
      titulo: t('rrhhDashboard.stats.absencesToday'),
      valor: estadisticas?.ausencias_hoy || 0,
      icono: UserX,
      color: 'from-orange-500 to-orange-600',
    },
    {
      titulo: t('rrhhDashboard.stats.avgAttendance'),
      valor: `${estadisticas?.promedio_asistencia || 0}%`,
      icono: Clock,
      color: 'from-purple-500 to-purple-600',
    },
  ];

  return (
    <div className="animate-fade-in space-y-4 sm:space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">{t('rrhhDashboard.title')}</h2>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1">
          {t('rrhhDashboard.subtitle')}
        </p>
      </div>

      <ActiveBanners />

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tarjetasEstadisticas.map((tarjeta) => {
          const Icono = tarjeta.icono;
          return (
            <Card key={tarjeta.titulo} className="relative overflow-hidden hover:shadow-lg transition-shadow duration-200">
              <div className={`absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br ${tarjeta.color} opacity-10 rounded-full -mr-12 -mt-12 sm:-mr-16 sm:-mt-16`}></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className={`p-2.5 sm:p-3 rounded-lg bg-gradient-to-br ${tarjeta.color}`}>
                    <Icono size={20} className="sm:w-6 sm:h-6 text-white" />
                  </div>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-1">
                  {tarjeta.valor}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{tarjeta.titulo}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Próximos Cumpleaños */}
        <Card title={t('rrhhDashboard.birthdays.title')}>
          <div className="space-y-2 sm:space-y-3">
            {cumpleanos.length > 0 ? (
              cumpleanos.map((emp) => (
                <div key={emp.id || emp.nombre_completo} className="flex items-center gap-3 p-2.5 sm:p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer active:scale-[0.98]">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {getInitials(emp.nombre_completo || 'User')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white text-sm sm:text-base truncate">
                      {emp.nombre_completo}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      {formatearFechaCumple(emp.fecha_nacimiento)}
                    </p>
                  </div>
                  <Calendar size={16} className="sm:w-5 sm:h-5 text-slate-400 flex-shrink-0" />
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400 italic">
                {t('rrhhDashboard.birthdays.empty')}
              </div>
            )}
          </div>
        </Card>

        {/* Alertas Recientes */}
        <Card title={t('rrhhDashboard.alerts.title')}>
          <div className="space-y-2 sm:space-y-3">
            {estadisticas?.alertas && estadisticas.alertas.length > 0 ? (
              estadisticas.alertas.map((alerta) => (
                <div key={alerta.id || alerta.texto} className="flex items-start gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <AlertCircle size={16} className={`sm:w-5 sm:h-5 mt-0.5 flex-shrink-0 ${alerta.tipo === 'error' ? 'text-red-500' :
                      alerta.tipo === 'warning' ? 'text-orange-500' :
                        alerta.tipo === 'success' ? 'text-green-500' :
                          'text-blue-500'
                    }`} />
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex-1">{alerta.texto}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400 italic text-sm">
                {t('rrhhDashboard.alerts.empty')}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Gráfico de Asistencia Semanal */}
      <Card title={t('rrhhDashboard.charts.weeklyAttendance')}>
        <div className="h-64 sm:h-80 w-full mt-4">
          <AttendanceChart data={estadisticas?.weekly_attendance} />
        </div>
      </Card>
    </div>
  );
};

export default DashboardRRHH;
