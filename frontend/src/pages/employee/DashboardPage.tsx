import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  CheckSquare, 
  Clock, 
  Calendar, 
  MapPin, 
  Bell, 
  ChevronRight, 
  CheckCircle2,
  AlertCircle,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip as RechartsTooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';
import Card from '../../components/ui/Card';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * DashboardPage (Employee)
 * 
 * Requisitos:
 * - Panel principal del empleado
 * - Reutilizar estilos existentes
 * - Contenido simulado
 * 
 * Idioma: Español (neutro/latinoamérica)
 */

interface Tarea {
  id: string;
  titulo: string;
  fechaVencimiento: string;
  prioridad: 'alta' | 'media' | 'baja';
  completada?: boolean;
}

interface RegistroAsistencia {
  fecha: string;
  entrada: string;
  salida: string;
  horas: string;
  estado: 'puntual' | 'tarde' | 'falta';
}

interface Reunion {
  id: string;
  titulo: string;
  hora: string;
  duracion: string;
  tipo: 'presencial' | 'virtual';
}

interface Notificacion {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: 'info' | 'alerta' | 'exito';
  fecha: string;
}

// Datos para gráficas
const COLORS_ATTENDANCE = ['#10b981', '#ef4444']; // Emerald-500, Red-500
const COLORS_PUNCTUALITY = ['#3b82f6', '#f59e0b']; // Blue-500, Amber-500
const COLORS_TASKS = ['#10b981', '#64748b']; // Emerald-500, Slate-500
const COLORS_REQUESTS = ['#10b981', '#f59e0b', '#ef4444']; // Emerald, Amber, Red

const DashboardEmployee: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const [cargando, setCargando] = useState(true);

  // --- Micro-insights / KPIs (desde backend) ---
  // NOTA: solo texto; no agrega layouts/card nuevos.
  const [avgArrivalMinutes, setAvgArrivalMinutes] = useState<number | null>(null);
  const [attendanceVsPrevMonthPct, setAttendanceVsPrevMonthPct] = useState<number | null>(null);
  const [streakNoAbsencesDays, setStreakNoAbsencesDays] = useState<number | null>(null);
  const [vacationDaysAvailable, setVacationDaysAvailable] = useState<number | null>(null);
  const [overdueTasksToday, setOverdueTasksToday] = useState<number | null>(null);

  // --- Charts: datos reales desde backend (por empleado autenticado) ---
  // Se mantiene el mismo shape que Recharts usa actualmente.
  const [dataAsistencia, setDataAsistencia] = useState([
    { name: 'present', value: 0 },
    { name: 'absent', value: 0 },
  ]);

  const [dataPuntualidad, setDataPuntualidad] = useState([
    { name: 'onTime', value: 0 },
    { name: 'late', value: 0 },
  ]);

  const [dataTareas, setDataTareas] = useState([
    { name: 'completed', value: 0 },
    { name: 'pending', value: 0 },
  ]);

  const [dataSolicitudes, setDataSolicitudes] = useState([
    { name: 'approved', value: 0 },
    { name: 'pending', value: 0 },
    { name: 'rejected', value: 0 },
  ]);

  // Lista de tareas (Mock con estado)
  const [tareasPendientes, setTareasPendientes] = useState<Tarea[]>([
    { id: '1', titulo: t('employeeDashboard.mockData.taskUpdateInfo'), fechaVencimiento: t('dashboard.today'), prioridad: 'alta', completada: false },
    { id: '2', titulo: t('employeeDashboard.mockData.taskPerformance'), fechaVencimiento: t('dashboard.tomorrow'), prioridad: 'media', completada: false },
    { id: '3', titulo: t('employeeDashboard.mockData.taskSecurity'), fechaVencimiento: t('employeeDashboard.mockData.dateJan15Short'), prioridad: 'baja', completada: false },
  ]);

  // Estado real para historial (mismo layout/tabla)
  const [asistenciaReciente, setAsistenciaReciente] = useState<RegistroAsistencia[]>([]);

  // Derived state for Task Chart
  const totalTasks = dataTareas.reduce((acc, curr) => acc + curr.value, 0);
  const completedTasks = dataTareas.find(d => d.name === 'completed')?.value || 0;
  const taskCompletionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const pendingTaskPercentage = 100 - taskCompletionPercentage;

  // Derived state for Attendance Chart
  const totalAttendance = dataAsistencia.reduce((acc, curr) => acc + curr.value, 0);
  const presentDays = dataAsistencia.find(d => d.name === 'present')?.value || 0;
  const attendancePercentage = totalAttendance > 0 ? Math.round((presentDays / totalAttendance) * 100) : 0;

  // Derived state for Punctuality Chart
  const totalPunctuality = dataPuntualidad.reduce((acc, curr) => acc + curr.value, 0);
  const onTime = dataPuntualidad.find(d => d.name === 'onTime')?.value || 0;
  const late = dataPuntualidad.find(d => d.name === 'late')?.value || 0;
  const punctualityPercentage = totalPunctuality > 0 ? Math.round((onTime / totalPunctuality) * 100) : 0;

  // Reemplazo: acciones ahora navegan/ejecutan comportamiento real (sin datos mock)
  const handleMarkTaskCompleted = () => {
    navigate('/empleado/tareas');
  };

  const handleRequestLeave = () => {
    navigate('/empleado/solicitudes');
  };

  const toogleTareaCompletada = (id: string) => {
    setTareasPendientes(prev => prev.map(tarea => {
      if (tarea.id === id) {
        return { ...tarea, completada: !tarea.completada };
      }
      return tarea;
    }));
  };

  // Helpers (solo texto)
  const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
  const monthEnd = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);

  const parseTimeToMinutes = (timeStr: unknown): number | null => {
    if (typeof timeStr !== 'string') return null;
    // admite "HH:MM" o "HH:MM:SS"
    const m = timeStr.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return null;
    const hh = Number(m[1]);
    const mm = Number(m[2]);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    return hh * 60 + mm;
  };

  const safeFetchJson = async (url: string) => {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  const formatAvgArrival = (minutes: number) => {
    const m = Math.abs(Math.round(minutes));
    if (minutes < 0) return t('employeeDashboard.insights.avgArrivalEarly', { minutes: m, defaultValue: `Llegas ${m} min antes en promedio` });
    if (minutes > 0) return t('employeeDashboard.insights.avgArrivalLate', { minutes: m, defaultValue: `Llegas ${m} min tarde en promedio` });
    return t('employeeDashboard.insights.avgArrivalOnTime', { defaultValue: 'Llegas a tiempo en promedio' });
  };

  const safeFetchBlob = async (url: string) => {
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.blob();
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const formatWorkedHours = (inTime: unknown, outTime: unknown) => {
    const inMin = parseTimeToMinutes(inTime);
    const outMin = parseTimeToMinutes(outTime);
    if (inMin === null || outMin === null) return '--';
    const diff = Math.max(0, outMin - inMin);
    const hh = Math.floor(diff / 60);
    const mm = diff % 60;
    return `${hh}h ${String(mm).padStart(2, '0')}m`;
  };

  const formatTime = (timeStr: unknown) => {
    if (typeof timeStr !== 'string') return '--:--';
    const m = timeStr.match(/^(\d{1,2}:\d{2})(?::\d{2})?$/);
    return m ? m[1] : timeStr;
  };

  const getAttendanceStatus = (row: any): RegistroAsistencia['estado'] => {
    const entrada = row?.hora_entrada ?? row?.entrada ?? row?.check_in;
    const tMin = parseTimeToMinutes(entrada);
    if (tMin === null) return 'puntual';
    const targetMinutes = 9 * 60;
    return tMin > targetMinutes ? 'tarde' : 'puntual';
  };

  const handleDownloadMyAttendancePdf = async () => {
    try {
      const base = '/api/rrhh';
      // Intento 1: DRF renderer/format pdf (si está configurado)
      // Intento 2: endpoint custom de exportación (si existiera)
      const candidates = [
        `${base}/asistencia/?format=pdf`,
        `${base}/asistencia/exportar_pdf/`,
        `${base}/asistencia/descargar_pdf/`,
      ];

      let lastErr: unknown = null;
      for (const url of candidates) {
        try {
          const blob = await safeFetchBlob(url);
          // Nombre del archivo
          const name = `mi_asistencia_${new Date().toISOString().slice(0, 10)}.pdf`;
          downloadBlob(blob, name);
          return;
        } catch (e) {
          lastErr = e;
        }
      }
      throw lastErr;
    } catch {
      // Silencioso: no romper UI
    }
  };

  // Carga de datos (charts) desde backend. No se toca el layout.
  useEffect(() => {
    let cancelado = false;

    async function cargarDashboardEmpleado() {
      try {
        // Backend real: RRHH expone /api/rrhh/* (ViewSets con filtros por usuario autenticado)
        const base = '/api/rrhh';

        const now = new Date();
        const start = monthStart(now);
        const end = monthEnd(now);
        const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const prevStart = monthStart(prev);
        const prevEnd = monthEnd(prev);

        const fecha_inicio = start.toISOString().slice(0, 10);
        const fecha_fin = end.toISOString().slice(0, 10);
        const fecha_inicio_prev = prevStart.toISOString().slice(0, 10);
        const fecha_fin_prev = prevEnd.toISOString().slice(0, 10);

        const urls = {
          asistenciaMes: `${base}/asistencia/?fecha_inicio=${encodeURIComponent(fecha_inicio)}&fecha_fin=${encodeURIComponent(fecha_fin)}`,
          asistenciaMesPrev: `${base}/asistencia/?fecha_inicio=${encodeURIComponent(fecha_inicio_prev)}&fecha_fin=${encodeURIComponent(fecha_fin_prev)}`,
          solicitudes: `${base}/solicitudes/`,
          tareas: `${base}/tareas/`,
          kpis: `${base}/kpis-empleado/mis_kpis/`,
        };

        const [asistRes, asistPrevRes, solRes, tarRes, kpiRes] = await Promise.allSettled([
          safeFetchJson(urls.asistenciaMes),
          safeFetchJson(urls.asistenciaMesPrev),
          safeFetchJson(urls.solicitudes),
          safeFetchJson(urls.tareas),
          safeFetchJson(urls.kpis),
        ]);

        // ---------- Asistencia + Puntualidad + Insights ----------
        if (!cancelado && asistRes.status === 'fulfilled') {
          const j = asistRes.value;
          const rows: any[] = Array.isArray(j) ? j : Array.isArray(j?.results) ? j.results : [];

          // Build historial reciente (mismo shape y tabla);
          // orden desc por fecha y limit a 3 para mantener el layout.
          const recent = [...rows]
            .filter(r => r?.fecha)
            .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
            .slice(0, 3)
            .map((r) => {
              const entrada = r?.hora_entrada ?? r?.entrada ?? r?.check_in;
              const salida = r?.hora_salida ?? r?.salida ?? r?.check_out;
              const estado = (typeof r?.estado === 'string'
                ? (String(r.estado).toLowerCase().includes('falta') ? 'falta' : String(r.estado).toLowerCase().includes('tarde') ? 'tarde' : 'puntual')
                : getAttendanceStatus(r)) as RegistroAsistencia['estado'];

              return {
                fecha: String(r.fecha),
                entrada: entrada ? formatTime(entrada) : '--:--',
                salida: salida ? formatTime(salida) : '--:--',
                horas: salida ? formatWorkedHours(entrada, salida) : '--',
                estado,
              };
            });

          setAsistenciaReciente(recent);

          // Campos esperados en RegistroAsistencia: fecha, hora_entrada, etc.
          let present = 0;
          let absent = 0;
          let onTimeCount = 0;
          let lateCount = 0;
          let sumArrivalDelta = 0;
          let countArrivalDelta = 0;

          // Hora objetivo: 09:00
          const targetMinutes = 9 * 60;

          // Asumimos: si hay registro en el día => presente.
          present = rows.length;

          for (const r of rows) {
            const tMin = parseTimeToMinutes(r?.hora_entrada ?? r?.entrada ?? r?.check_in);
            if (tMin === null) continue;
            const delta = tMin - targetMinutes;
            sumArrivalDelta += delta;
            countArrivalDelta += 1;
            if (delta <= 0) onTimeCount += 1;
            else lateCount += 1;
          }

          setDataAsistencia([
            { name: 'present', value: Number.isFinite(present) ? present : 0 },
            { name: 'absent', value: Number.isFinite(absent) ? absent : 0 },
          ]);

          setDataPuntualidad([
            { name: 'onTime', value: Number.isFinite(onTimeCount) ? onTimeCount : 0 },
            { name: 'late', value: Number.isFinite(lateCount) ? lateCount : 0 },
          ]);

          // Promedio de llegada (solo si hay entradas)
          if (countArrivalDelta > 0) {
            setAvgArrivalMinutes(sumArrivalDelta / countArrivalDelta);
          } else {
            setAvgArrivalMinutes(null);
          }

          // Streak sin faltas: no podemos inferir faltas sin modelo; usamos r.estado si existe.
          // Si el backend expone estado='falta' indicará faltas. Si no, dejamos null.
          const hasEstado = rows.some(r => typeof r?.estado === 'string');
          if (hasEstado) {
            // calculamos rachas consecutivas de NO 'falta' desde hoy hacia atrás si hay datos diarios.
            // como el dataset puede ser incompleto, solo mostramos si hay al menos 3 días seguidos.
            const ordered = [...rows]
              .filter(r => r?.fecha)
              .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
            let streak = 0;
            for (const r of ordered) {
              const est = String(r?.estado || '').toLowerCase();
              if (est === 'falta') break;
              streak += 1;
            }
            setStreakNoAbsencesDays(streak > 0 ? streak : null);
          } else {
            setStreakNoAbsencesDays(null);
          }
        }

        // Comparación vs mes anterior (por presentes)
        if (!cancelado && asistRes.status === 'fulfilled' && asistPrevRes.status === 'fulfilled') {
          const cur = asistRes.value;
          const prevJ = asistPrevRes.value;
          const curRows: any[] = Array.isArray(cur) ? cur : Array.isArray(cur?.results) ? cur.results : [];
          const prevRows: any[] = Array.isArray(prevJ) ? prevJ : Array.isArray(prevJ?.results) ? prevJ.results : [];
          const curCount = curRows.length;
          const prevCount = prevRows.length;
          if (prevCount > 0) {
            setAttendanceVsPrevMonthPct(((curCount - prevCount) / prevCount) * 100);
          } else {
            setAttendanceVsPrevMonthPct(null);
          }
        }

        // ---------- Tareas (Progreso + alertas) ----------
        if (!cancelado && tarRes.status === 'fulfilled') {
          const j = tarRes.value;
          const rows: any[] = Array.isArray(j) ? j : Array.isArray(j?.results) ? j.results : [];

          let completed = 0;
          let pending = 0;
          let overdueToday = 0;

          const todayStart = startOfDay(new Date());
          const todayEnd = endOfDay(new Date());

          for (const r of rows) {
            const status = String(r?.status ?? '').toLowerCase();
            const isCompleted = status === 'completed';
            if (isCompleted) completed += 1;
            else pending += 1;

            // "dueDate"/"fechaVencimiento" tentativo. Si no existe, no mostramos alerta.
            const dueRaw = r?.dueDate ?? r?.due_date ?? r?.fechaVencimiento ?? r?.fecha_vencimiento;
            if (!dueRaw) continue;
            const due = new Date(dueRaw);
            if (Number.isNaN(due.getTime())) continue;
            if (!isCompleted && due >= todayStart && due <= todayEnd) overdueToday += 1;
          }

          setDataTareas([
            { name: 'completed', value: completed },
            { name: 'pending', value: pending },
          ]);

          setOverdueTasksToday(overdueToday > 0 ? overdueToday : null);
        }

        // ---------- Solicitudes (permisos) ----------
        if (!cancelado && solRes.status === 'fulfilled') {
          const j = solRes.value;
          const rows: any[] = Array.isArray(j) ? j : Array.isArray(j?.results) ? j.results : [];

          let approved = 0;
          let pending = 0;
          let rejected = 0;

          for (const r of rows) {
            const st = String(r?.estado ?? r?.status ?? '').toLowerCase();
            if (st.includes('aprob')) approved += 1;
            else if (st.includes('pend')) pending += 1;
            else if (st.includes('rech')) rejected += 1;
          }

          setDataSolicitudes([
            { name: 'approved', value: approved },
            { name: 'pending', value: pending },
            { name: 'rejected', value: rejected },
          ]);
        }

        // ---------- KPIs (vacaciones disponibles) ----------
        if (!cancelado && kpiRes.status === 'fulfilled') {
          const rows: any[] = Array.isArray(kpiRes.value) ? kpiRes.value : [];
          // buscamos un kpi por nombre/código que haga match con vacaciones disponibles
          const vac = rows.find(k => {
            const n = String(k?.definicion_kpi?.nombre ?? k?.definicion_kpi?.codigo ?? k?.nombre ?? '').toLowerCase();
            return n.includes('vac') || n.includes('vacacion');
          });
          const v = vac?.valor_actual ?? vac?.valorActual ?? null;
          setVacationDaysAvailable(Number.isFinite(Number(v)) ? Number(v) : null);
        }
      } catch {
        // En caso de error global, seguimos mostrando el dashboard (con ceros) + estados vacíos.
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    if (usuario) cargarDashboardEmpleado();

    return () => {
      cancelado = true;
    };
  }, [usuario]);

  // Textos visibles (i18n; NO hardcode)
  // IMPORTANTE: defaultValue en español evita que se muestren keys cuando falten traducciones.
  const chartTitleMain = t('employeeDashboard.charts.title', { defaultValue: 'Resumen Estadístico' });
  const chartTitleAttendance = t('employeeDashboard.charts.attendance.title', { defaultValue: 'Asistencia mensual' });
  const chartTitlePunctuality = t('employeeDashboard.charts.punctuality', { defaultValue: 'Puntualidad' });
  const chartTitleTasks = t('employeeDashboard.charts.tasks.title', { defaultValue: 'Progreso de tareas' });
  const chartTitleRequests = t('employeeDashboard.charts.requests.title', { defaultValue: 'Estado de mis solicitudes' });
  const actionViewDetails = t('employeeDashboard.charts.actions.viewDetails', { defaultValue: 'Ver detalle' });
  const actionRequestLeave = t('employeeDashboard.charts.actions.requestLeave', { defaultValue: 'Solicitar permiso' });

  // Datos simulados (Mock data) - se mantienen para tablas/listas existentes (no son charts)
  const reunionesHoy: Reunion[] = [
    { id: '1', titulo: t('employeeDashboard.mockData.meetingDaily'), hora: '10:00 AM', duracion: '30 min', tipo: 'virtual' },
    { id: '2', titulo: t('employeeDashboard.mockData.meetingReview'), hora: '03:00 PM', duracion: '1h', tipo: 'presencial' },
  ];

  const notificaciones: Notificacion[] = [
    { id: '1', titulo: t('employeeDashboard.mockData.notifDocTitle'), mensaje: t('employeeDashboard.mockData.notifDocMsg'), tipo: 'info', fecha: t('employeeDashboard.mockData.timeAgo2h') },
    { id: '2', titulo: t('employeeDashboard.mockData.notifReminderTitle'), mensaje: t('employeeDashboard.mockData.notifReminderMsg'), tipo: 'alerta', fecha: t('employeeDashboard.mockData.timeAgo5h') },
  ];

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-500">{t('employeeDashboard.loading')}</p>
        </div>
      </div>
    );
  }

  // Componentes auxiliares para mantener el código limpio
  const PrioridadBadge = ({ prioridad }: { prioridad: Tarea['prioridad'] }) => {
    const colores = {
      alta: 'bg-red-100 text-red-700',
      media: 'bg-amber-100 text-amber-700',
      baja: 'bg-blue-100 text-blue-700',
    };
    
    // Mapeo seguro para las claves de traducción
    const translationKey = prioridad === 'alta' ? 'high' : prioridad === 'media' ? 'medium' : 'low';
    
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colores[prioridad]}`}>
        {t(`priority.${translationKey}`)}
      </span>
    );
  };

  const EstadoAsistenciaBadge = ({ estado }: { estado: RegistroAsistencia['estado'] }) => {
    const colores = {
      puntual: 'bg-emerald-100 text-emerald-700',
      tarde: 'bg-amber-100 text-amber-700',
      falta: 'bg-red-100 text-red-700',
    };
    
    const translationKey = estado === 'puntual' ? 'punctual' : estado === 'tarde' ? 'late' : 'absent';
    
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colores[estado]}`}>
        {t(`attendanceStatus.${translationKey}`)}
      </span>
    );
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('employeeDashboard.title', { defaultValue: 'Panel principal' })}</h1>
          <p className="text-slate-500 mt-1">{t('employeeDashboard.welcomeSub', { name: usuario?.first_name || t('employeeDashboard.employeeFallback', { defaultValue: 'Empleado' }), defaultValue: 'Bienvenido de nuevo, {{name}}.' })}</p>
        </div>
        
        <button 
          onClick={() => navigate('/empleado/asistencia')}
          className="inline-flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          <Clock size={16} />
          {t('employeeDashboard.registerAttendance', { defaultValue: 'Registrar asistencia' })}
        </button>
      </div>

      {/* Sección de Estadísticas (Gráficas) */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
          <PieChartIcon className="text-slate-500" size={20} />
          {chartTitleMain}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Gráfica 1: Asistencia Mensual */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{chartTitleAttendance}</h3>
            <div className="h-40 w-full relative min-w-0" style={{ minHeight: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dataAsistencia}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {dataAsistencia.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_ATTENDANCE[index % COLORS_ATTENDANCE.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const key = String(payload[0].name);
                        const label =
                          key === 'present'
                            ? t('employeeDashboard.charts.attendance.present', { defaultValue: 'Asistidos' })
                            : key === 'absent'
                              ? t('employeeDashboard.charts.attendance.absent', { defaultValue: 'Ausencias' })
                              : t('employeeDashboard.charts.attendance.unknown', { defaultValue: 'Estado' });
                        return (
                          <div className="bg-white p-2 border border-slate-200 rounded shadow-lg text-xs">
                            <p className="font-semibold text-slate-800">
                              {label}: {payload[0].value}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                 <span className="text-xl font-bold text-slate-800">{attendancePercentage}%</span>
              </div>
            </div>

            {/* Estados vacíos + micro-insights (SIN botones nuevos) */}
            {totalAttendance === 0 ? (
              <p className="mt-2 text-xs text-slate-500 text-center">{t('employeeDashboard.charts.attendance.empty')}</p>
            ) : (
              <div className="mt-2 space-y-1 text-xs text-slate-600">
                {avgArrivalMinutes !== null ? (
                  <p className="text-center">{formatAvgArrival(avgArrivalMinutes)}</p>
                ) : null}
                {attendanceVsPrevMonthPct !== null ? (
                  <p className="text-center">
                    {t('employeeDashboard.insights.attendanceVsPrevMonth', {
                      sign: attendanceVsPrevMonthPct > 0 ? '+' : '',
                      percent: Math.round(attendanceVsPrevMonthPct),
                    })}
                  </p>
                ) : null}
                {streakNoAbsencesDays !== null ? (
                  <p className="text-center">{t('employeeDashboard.insights.streakNoAbsences', { days: streakNoAbsencesDays })}</p>
                ) : null}
              </div>
            )}

            <div className="mt-2 flex justify-center gap-4 text-xs text-slate-500 mb-4">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                {t('employeeDashboard.charts.attendance.present', { defaultValue: 'Asistidos' })}
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                {t('employeeDashboard.charts.attendance.absent', { defaultValue: 'Ausencias' })}
              </div>
            </div>
            <button 
              onClick={() => navigate('/empleado/asistencia')}
              className="w-full mt-auto py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
               <Clock size={14} />
               {t('employeeDashboard.charts.actions.registerAttendance')}
            </button>
          </Card>

          {/* Gráfica 2: Puntualidad */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{chartTitlePunctuality}</h3>
            <div className="h-40 w-full relative min-w-0" style={{ minHeight: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dataPuntualidad}
                    cx="50%"
                    cy="50%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={0}
                    dataKey="value"
                  >
                    {dataPuntualidad.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_PUNCTUALITY[index % COLORS_PUNCTUALITY.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const key = String(payload[0].name);
                        const label =
                          key === 'onTime'
                            ? t('employeeDashboard.charts.punctuality.onTime', { defaultValue: 'A tiempo' })
                            : key === 'late'
                              ? t('employeeDashboard.charts.punctuality.late', { defaultValue: 'Tardanzas' })
                              : t('employeeDashboard.charts.punctuality.unknown', { defaultValue: 'Estado' });
                        return (
                          <div className="bg-white p-2 border border-slate-200 rounded shadow-lg text-xs">
                            <p className="font-semibold text-slate-800">
                              {label}: {payload[0].value}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none mt-8">
                 <span className="text-xl font-bold text-slate-800">{punctualityPercentage}%</span>
              </div>
            </div>

            {/* KPI personal simple */}
            <p className="mt-2 text-xs text-slate-600 text-center">{t('employeeDashboard.kpis.punctuality', { percent: punctualityPercentage })}</p>

            <div className="mt-2 flex justify-center gap-4 text-xs text-slate-500 mb-4">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                {t('employeeDashboard.charts.punctuality.onTime', { defaultValue: 'A tiempo' })}
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                {t('employeeDashboard.charts.punctuality.late', { defaultValue: 'Tardanzas' })}
              </div>
            </div>
            <button 
              onClick={() => navigate('/empleado/asistencia')}
              className="w-full mt-auto py-2 px-4 text-blue-600 hover:text-blue-800 text-xs font-semibold hover:bg-blue-50 rounded-lg transition-colors flex items-center justify-center group"
              title={actionViewDetails}
            >
               {actionViewDetails}
               <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </Card>

          {/* Gráfica 3: Progreso de Tareas */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{chartTitleTasks}</h3>
            <div className="flex flex-col h-40 justify-center gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">{t('employeeDashboard.charts.tasks.completed')}</span>
                  <span className="font-bold text-emerald-600">{taskCompletionPercentage}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div className="bg-emerald-500 h-2.5 rounded-full" style={{ width: `${taskCompletionPercentage}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">{t('employeeDashboard.charts.tasks.pending')}</span>
                  <span className="font-bold text-slate-500">{pendingTaskPercentage}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div className="bg-slate-400 h-2.5 rounded-full" style={{ width: `${pendingTaskPercentage}%` }}></div>
                </div>
              </div>
            </div>

            {/* Estado vacío + alerta contextual */}
            {totalTasks === 0 || (dataTareas.find(d => d.name === 'pending')?.value || 0) === 0 ? (
              <p className="mt-2 text-xs text-slate-500 text-center">{t('employeeDashboard.charts.tasks.empty')}</p>
            ) : overdueTasksToday ? (
              <p className="mt-2 text-xs text-amber-700 text-center">{t('employeeDashboard.alerts.tasksDueToday', { count: overdueTasksToday })}</p>
            ) : null}

            {/* KPI personal */}
            <p className="mt-2 text-xs text-slate-600 text-center">{t('employeeDashboard.kpis.taskCompletion', { percent: taskCompletionPercentage })}</p>

            <button 
              onClick={() => navigate('/empleado/tareas')}
              className="w-full mt-4 py-2 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 active:scale-95 transform"
            >
               <CheckCircle2 size={14} />
               {t('employeeDashboard.charts.actions.markCompleted')}
            </button>
          </Card>

          {/* Gráfica 4: Solicitudes */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{chartTitleRequests}</h3>
            <div className="h-40 w-full min-w-0" style={{ minHeight: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataSolicitudes}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" hide />
                  <YAxis hide />
                  <RechartsTooltip 
                    cursor={{ fill: 'transparent' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const key = String(payload[0].payload.name);
                        const label =
                          key === 'approved'
                            ? t('employeeDashboard.charts.requests.approved', { defaultValue: 'Aprobadas' })
                            : key === 'pending'
                              ? t('employeeDashboard.charts.requests.pending', { defaultValue: 'Pendientes' })
                              : key === 'rejected'
                                ? t('employeeDashboard.charts.requests.rejected', { defaultValue: 'Rechazadas' })
                                : t('employeeDashboard.charts.requests.unknown', { defaultValue: 'Estado' });
                        return (
                          <div className="bg-white p-2 border border-slate-200 rounded shadow-lg text-xs">
                            <p className="font-semibold">{label}: {payload[0].value}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {dataSolicitudes.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_REQUESTS[index % COLORS_REQUESTS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Estado vacío + KPI vacaciones */}
            {(dataSolicitudes.reduce((acc, r) => acc + (r.value || 0), 0) === 0) ? (
              <p className="mt-2 text-xs text-slate-500 text-center">{t('employeeDashboard.charts.requests.empty')}</p>
            ) : null}
            {vacationDaysAvailable !== null ? (
              <p className="mt-2 text-xs text-slate-600 text-center">{t('employeeDashboard.kpis.vacationDaysAvailable', { days: vacationDaysAvailable })}</p>
            ) : null}

            <div className="mt-2 flex justify-center gap-2 text-[10px] text-slate-500 overflow-hidden mb-4">
               {/* Leyenda manual pequeña */}
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div>{t('employeeDashboard.charts.requests.approved', { defaultValue: 'Aprobadas' })}</span>
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div>{t('employeeDashboard.charts.requests.pending', { defaultValue: 'Pendientes' })}</span>
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div>{t('employeeDashboard.charts.requests.rejected', { defaultValue: 'Rechazadas' })}</span>
            </div>
            <button 
               onClick={() => navigate('/empleado/solicitudes')}
               className="w-full mt-auto py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 active:scale-95 transform"
            >
               {actionRequestLeave}
            </button>
          </Card>
        </div>
      </div>

      {/* Grid Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Columna Izquierda (2/3 ancho) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* 2) Resumen de Asistencia */}
          <Card>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Clock className="text-slate-500" size={20} />
              {t('employeeDashboard.attendanceSummary')}
            </h2>
            <div className="p-4 bg-blue-50 rounded-lg flex items-start gap-3 border border-blue-100">
              <Clock className="text-blue-600 shrink-0 mt-0.5" size={20} />
              <div className="text-blue-900">
                <span className="font-semibold block mb-1 text-lg">{t('employeeDashboard.myAttendance')}</span> 
                {t('employeeDashboard.monthlySummary', { percent: attendancePercentage, late: late })}
              </div>
            </div>
          </Card>

          {/* 3) Registro / rol de asistencias */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="text-slate-500" size={20} />
                {t('employeeDashboard.attendanceLog')}
              </h2>
              <div className="flex gap-2">
                <button 
                  onClick={handleDownloadMyAttendancePdf}
                  className="text-sm bg-white border border-slate-200 text-slate-600 px-3 py-1 rounded-md font-medium hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  title={t('employeeDashboard.charts.actions.downloadReport', { defaultValue: 'Descargar mi asistencia' })}
                >
                  {t('employeeDashboard.charts.actions.downloadReport', { defaultValue: 'Descargar mi asistencia' })}
                </button>
                <button 
                  onClick={() => navigate('/empleado/asistencia')}
                  className="text-sm text-blue-600 font-medium hover:underline flex items-center"
                >
                  {t('employeeDashboard.viewHistory', { defaultValue: 'Ver historial' })} <ChevronRight size={16} />
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">{t('common.date')}</th>
                    <th className="px-4 py-3">{t('attendance.checkIn')}</th>
                    <th className="px-4 py-3">{t('attendance.checkOut')}</th>
                    <th className="px-4 py-3">{t('attendance.workedHours')}</th>
                    <th className="px-4 py-3">{t('common.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {asistenciaReciente.map((registro, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900">{registro.fecha}</td>
                      <td className="px-4 py-3 text-slate-600">{registro.entrada}</td>
                      <td className="px-4 py-3 text-slate-600">{registro.salida}</td>
                      <td className="px-4 py-3 text-slate-600">{registro.horas}</td>
                      <td className="px-4 py-3">
                        <EstadoAsistenciaBadge estado={registro.estado} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* 1) Tareas Pendientes */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckSquare className="text-slate-500" size={20} />
                {t('employeeDashboard.pendingTasks')}
              </h2>
              <button 
                onClick={() => navigate('/empleado/tareas')} 
                className="text-sm text-blue-600 font-medium hover:underline flex items-center"
              >
                {t('employeeDashboard.viewAll')} <ChevronRight size={16} />
              </button>
            </div>

            <div className="space-y-3">
              {tareasPendientes.map((tarea) => (
                <div 
                  key={tarea.id} 
                  className={`flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer group ${
                    tarea.completada 
                      ? 'bg-slate-50 border-slate-100 opacity-60' 
                      : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                  }`}
                  onClick={() => toogleTareaCompletada(tarea.id)}
                >
                  <div className="mt-0.5">
                    <div 
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                        tarea.completada 
                          ? 'bg-emerald-500 border-emerald-500 text-white' 
                          : 'border-slate-300 group-hover:border-slate-400 text-transparent'
                      }`}
                    >
                      <CheckCircle2 size={14} fill="currentColor" className={tarea.completada ? 'text-white' : 'opacity-0'} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate transition-colors ${
                      tarea.completada ? 'text-slate-500 line-through' : 'text-slate-900'
                    }`}>
                      {tarea.titulo}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} /> {t('employeeDashboard.due', { date: tarea.fechaVencimiento })}
                      </span>
                      <PrioridadBadge prioridad={tarea.prioridad} />
                    </div>
                  </div>
                  {!tarea.completada && (
                    <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500" />
                  )}
                </div>
              ))}
            </div>
          </Card>

        </div>

        {/* Columna Derecha (1/3 ancho) */}
        <div className="space-y-6">

          {/* Reuniones */}
          <Card>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Calendar className="text-slate-500" size={20} />
              {t('employeeDashboard.todaysMeetings')}
            </h2>
            <div className="space-y-4">
              {reunionesHoy.map((reunion) => (
                <div key={reunion.id} className="flex gap-3 relative pl-4 border-l-2 border-slate-200">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">{reunion.titulo}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <Clock size={12} /> {reunion.hora} ({reunion.duracion})
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <MapPin size={12} /> {reunion.tipo === 'presencial' ? t('meetingType.office') : t('meetingType.virtual')}
                    </div>
                  </div>
                </div>
              ))}
              
              {reunionesHoy.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">{t('employeeDashboard.noMeetings')}</p>
              )}
            </div>
          </Card>

          {/* Notificaciones Importantes */}
          <Card>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Bell className="text-slate-500" size={20} />
              {t('employeeDashboard.notifications')}
            </h2>
            <div className="space-y-4">
              {notificaciones.map((notificacion) => (
                <div key={notificacion.id} className="flex gap-3">
                  <div className={`shrink-0 mt-0.5 ${
                    notificacion.tipo === 'info' ? 'text-blue-500' :
                    notificacion.tipo === 'alerta' ? 'text-amber-500' : 'text-emerald-500'
                  }`}>
                    {notificacion.tipo === 'alerta' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{notificacion.titulo}</h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{notificacion.mensaje}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block uppercase tracking-wide">{notificacion.fecha}</span>
                  </div>
                </div>
              ))}
            </div>
            
            <button
              onClick={() => navigate('/empleado/notificaciones')}
              className="w-full mt-4 text-xs font-semibold text-slate-600 hover:text-slate-900 text-center py-2 border-t border-slate-100"
            >
              {t('employeeDashboard.viewAllNotifications', { defaultValue: 'Ver notificaciones' })}
            </button>
          </Card>

          {/* Enlaces Rápidos (Atajos) */}
          <Card>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-3">{t('employeeDashboard.quickAccess.title')}</h2>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => navigate('/empleado/solicitudes')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.requestLeave')}
              </button>
              <button onClick={() => navigate('/empleado/documentos')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.myDocuments')}
              </button>
              <button onClick={() => navigate('/empleado/desempeno')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.myGoals')}
              </button>
              <button onClick={() => navigate('/perfil')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.myProfile')}
              </button>
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
};

export default DashboardEmployee;
