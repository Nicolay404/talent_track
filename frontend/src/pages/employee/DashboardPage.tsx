import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  CheckSquare, 
  Clock, 
  Calendar, 
  MapPin, 
  ChevronRight, 
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  User,
  ArrowRight
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer 
} from 'recharts';
import Card from '../../components/ui/Card';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import apiClient from '../../services/apiClient';
import ActiveBanners from '../../components/layout/ActiveBanners';

/**
 * DashboardPage (Employee) - TalentTrack
 * VersiÃ³n Refactorizada: Datos Reales + i18n
 */

interface ChartDataItem {
  name: string;
  value: number;
  [key: string]: string | number;
}

interface StatsResponse {
  charts: {
    asistencia: ChartDataItem[];
    puntualidad: ChartDataItem[];
    tareas: ChartDataItem[];
    solicitudes: ChartDataItem[];
  };
  insights: {
    avgArrivalMinutes: number;
    attendanceVsPrevMonthPct: number;
    streakNoAbsencesDays: number;
    vacationDaysAvailable: number;
    overdueTasksToday: number;
  };
  recentAttendance: {
    fecha: string;
    entrada: string;
    salida: string;
    horas: string;
    estado: string;
  }[];
  horario: {
    asignado: boolean;
    nombre: string;
    entrada: string | null;
    salida: string | null;
    estado_hoy: 'trabajando' | 'fuera_horario' | 'descanso' | 'finalizado';
    mensaje: string;
  };
}

// Colores Corporativos
const COLORS = {
  emerald: '#10b981',
  red: '#ef4444',
  blue: '#3b82f6',
  amber: '#f59e0b',
  slate: '#64748b',
};

const DashboardEmployee: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const [cargando, setCargando] = useState(true);
  const [stats, setStats] = useState<StatsResponse | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setCargando(true);
        const response = await apiClient.get<StatsResponse>('/api/hr/dashboard/employee-stats/');
        setStats(response.data);
      } catch (error) {
        console.error('Error fetching employee stats:', error);
      } finally {
        setCargando(false);
      }
    };

    fetchStats();
  }, []);

  if (cargando) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  // CÃ¡lculos de porcentajes para las tarjetas
  const getPercentage = (data: ChartDataItem[], name: string) => {
    const total = data.reduce((acc, curr) => acc + curr.value, 0);
    if (total === 0) return 0;
    const value = data.find(d => d.name === name)?.value || 0;
    return Math.round((value / total) * 100);
  };

  const attendancePct = stats ? getPercentage(stats.charts.asistencia, 'present') : 0;
  const punctualityPct = stats ? getPercentage(stats.charts.puntualidad, 'onTime') : 0;
  const tasksPct = stats ? getPercentage(stats.charts.tareas, 'completed') : 0;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header & Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            {t('employeeDashboard.welcome', { name: usuario?.first_name || usuario?.email.split('@')[0] })}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">{t('employeeDashboard.welcomeSubtitle')}</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => navigate('/empleado/asistencia')}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Clock size={18} />
            <span>{t('employeeDashboard.markAttendance')}</span>
          </button>
          <button 
            onClick={() => navigate('/empleado/solicitudes')}
            className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Calendar size={18} />
            <span>{t('employeeDashboard.requestLeave')}</span>
          </button>
        </div>
      </div>

      {/* Banners Activos */}
      <ActiveBanners />

      {/* Horario Actual Status */}
      {stats?.horario && (
        <Card className="p-4 border-l-4 border-l-brand-600 bg-white dark:bg-slate-800 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${
                stats.horario.estado_hoy === 'trabajando' ? 'bg-emerald-100 text-emerald-600' : 
                stats.horario.estado_hoy === 'descanso' ? 'bg-blue-100 text-blue-600' :
                'bg-slate-100 text-slate-600'
              }`}>
                <Clock size={24} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  {stats.horario.nombre}
                  {stats.horario.estado_hoy === 'trabajando' && (
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  )}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {stats.horario.entrada && stats.horario.salida 
                    ? `${stats.horario.entrada} - ${stats.horario.salida}`
                    : stats.horario.mensaje}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden md:block">
                <p className={`text-xs font-bold uppercase tracking-wider ${
                  stats.horario.estado_hoy === 'trabajando' ? 'text-emerald-600' : 'text-slate-500'
                }`}>
                  {stats.horario.estado_hoy === 'trabajando' ? t('employeeDashboard.charts.schedule.working') : 
                   stats.horario.estado_hoy === 'descanso' ? t('employeeDashboard.charts.schedule.break') : 
                   stats.horario.estado_hoy === 'finalizado' ? t('employeeDashboard.charts.schedule.finished') : t('employeeDashboard.charts.schedule.off')}
                </p>
                <p className="text-xs text-slate-400">{stats.horario.mensaje}</p>
              </div>
              <button 
                onClick={() => navigate('/empleado/asistencia')}
                className="text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-md transition-colors font-medium flex items-center gap-1"
              >
                {t('employeeDashboard.charts.schedule.viewFull')} <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Asistencia Card */}
        <Card className="p-5 border-none shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <CheckCircle2 size={24} />
            </div>
            <span className="text-2xl font-bold text-slate-800 dark:text-white">{attendancePct}%</span>
          </div>
          <h3 className="text-slate-600 dark:text-slate-300 text-sm font-medium">{t('employeeDashboard.charts.attendance.title')}</h3>
          <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${attendancePct}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
            {stats?.insights.streakNoAbsencesDays} {t('employeeDashboard.insights.streakValue', { days: stats?.insights.streakNoAbsencesDays })}
          </p>
        </Card>

        {/* Puntualidad Card */}
        <Card className="p-5 border-none shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg">
              <Clock size={24} />
            </div>
            <span className="text-2xl font-bold text-slate-800 dark:text-white">{punctualityPct}%</span>
          </div>
          <h3 className="text-slate-600 dark:text-slate-300 text-sm font-medium">{t('employeeDashboard.charts.punctuality.title')}</h3>
          <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${punctualityPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
            {stats?.insights.avgArrivalMinutes !== undefined && (
              stats.insights.avgArrivalMinutes > 0 
                ? t('employeeDashboard.insights.avgArrivalLate', { minutes: stats.insights.avgArrivalMinutes })
                : t('employeeDashboard.insights.avgArrivalEarly', { minutes: Math.abs(stats.insights.avgArrivalMinutes) })
            )}
          </p>
        </Card>

        {/* Tareas Card */}
        <Card className="p-5 border-none shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg">
              <CheckSquare size={24} />
            </div>
            <span className="text-2xl font-bold text-slate-800 dark:text-white">{tasksPct}%</span>
          </div>
          <h3 className="text-slate-600 dark:text-slate-300 text-sm font-medium">{t('employeeDashboard.charts.tasks.title')}</h3>
          <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${tasksPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
            {stats?.insights.overdueTasksToday} {t('employeeDashboard.insights.overdueTasksValue', { count: stats?.insights.overdueTasksToday })}
          </p>
        </Card>

        {/* Vacaciones Card */}
        <Card className="p-5 border-none shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-lg">
              <Calendar size={24} />
            </div>
            <span className="text-2xl font-bold text-slate-800 dark:text-white">{stats?.insights.vacationDaysAvailable}</span>
          </div>
          <h3 className="text-slate-600 dark:text-slate-300 text-sm font-medium">{t('employeeDashboard.insights.vacations')}</h3>
          <button 
            onClick={() => navigate('/empleado/solicitudes')}
            className="mt-4 text-xs text-red-600 dark:text-red-400 font-semibold flex items-center gap-1 hover:underline"
          >
            {t('employeeDashboard.requestLeave')} <ChevronRight size={14} />
          </button>
        </Card>
      </div>

      {/* Secondary Section: Charts & Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trends (Chart) */}
        <Card className="p-6 lg:col-span-2 border-none shadow-sm" title={t('employeeDashboard.charts.attendance.title')}>
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-slate-500 dark:text-slate-400">{t('employeeDashboard.charts.attendance.description')}</p>
            <button 
              onClick={() => navigate('/empleado/asistencia')}
              className="text-xs text-brand-600 dark:text-brand-400 font-medium flex items-center gap-1 hover:underline"
            >
              {t('employeeDashboard.attendance.viewMore')} <ArrowRight size={12} />
            </button>
          </div>
          <div className="h-[300px] w-full">
            {stats && stats.charts.asistencia.some(d => d.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.charts.asistencia}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    <Cell fill={COLORS.emerald} />
                    <Cell fill={COLORS.red} />
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500">
                <AlertCircle size={40} className="mb-2 opacity-20" />
                <p>{t('employeeDashboard.charts.attendance.empty')}</p>
              </div>
            )}
          </div>
        </Card>

        {/* Quick Recent Activity */}
        <Card className="p-6 border-none shadow-sm" title={t('employeeDashboard.attendance.title')}>
          <div className="space-y-4">
            {stats?.recentAttendance.length === 0 ? (
              <p className="text-center text-slate-400 dark:text-slate-500 py-10">{t('employeeDashboard.attendance.empty')}</p>
            ) : (
              stats?.recentAttendance.map((row, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${row.estado === 'puntual' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400'}`}>
                      <Clock size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{row.fecha}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{row.entrada} - {row.salida}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{row.horas}</p>
                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${row.estado === 'puntual' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'}`}>
                      {row.estado}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
          <button 
            onClick={() => navigate('/empleado/asistencia')}
            className="w-full mt-6 py-2 text-sm text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {t('employeeDashboard.attendance.viewMore')}
          </button>
        </Card>
      </div>
      
      {/* Bottom Section: Link to KPIs/Performance */}
      <div className="flex justify-center pt-4">
        <button 
          onClick={() => navigate('/empleado/desempeno')}
          className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors py-2 px-4"
        >
          <TrendingUp size={20} />
          <span className="font-medium underline decoration-dotted underline-offset-4 tracking-tight">
            {t('employeeDashboard.attendance.viewMore')} {t('navigation.kpis')}
          </span>
        </button>
      </div>
    </div>
  );
};

export default DashboardEmployee;
