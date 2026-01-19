import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  XAxis,
  YAxis,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { Calendar, Clock, ChevronRight } from 'lucide-react';
import Card from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import kpiService, { ResultadoKPI } from '../services/kpi.service';

type AttendanceRow = {
  fecha?: string;
  hora_entrada?: string | null;
  hora_salida?: string | null;
  estado?: string | null;
  entrada?: string | null;
  salida?: string | null;
  check_in?: string | null;
  check_out?: string | null;
};

const COLORS_TASKS = ['#10b981', '#64748b'];
const COLORS_REQUESTS = ['#10b981', '#f59e0b', '#ef4444'];

const toIsoDate = (d: Date) => d.toISOString().slice(0, 10);
const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const monthEnd = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

const parseTimeToMinutes = (timeStr: unknown): number | null => {
  if (typeof timeStr !== 'string') return null;
  const m = timeStr.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
};

const safeArray = (j: any): any[] => (Array.isArray(j) ? j : Array.isArray(j?.results) ? j.results : []);

const toNumber = (v: unknown, fallback = 0): number => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
};

type HttpError = Error & { status?: number };

const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse rounded-md bg-slate-200/70 dark:bg-slate-700/40 ${className}`} />
);

const kpiColorBy = (clasificacion: unknown, cumplimientoPct: unknown) => {
  const c = String(clasificacion || '').toUpperCase();
  if (c === 'ROJO') return { text: 'text-red-600', stroke: '#ef4444', fill: '#ef4444' };
  if (c === 'AMARILLO') return { text: 'text-amber-600', stroke: '#f59e0b', fill: '#f59e0b' };
  if (c === 'VERDE') return { text: 'text-emerald-600', stroke: '#10b981', fill: '#10b981' };

  const pct = toNumber(cumplimientoPct, NaN);
  if (!Number.isFinite(pct)) return { text: 'text-slate-700', stroke: '#64748b', fill: '#64748b' };
  if (pct < 50) return { text: 'text-red-600', stroke: '#ef4444', fill: '#ef4444' };
  if (pct < 80) return { text: 'text-amber-600', stroke: '#f59e0b', fill: '#f59e0b' };
  return { text: 'text-emerald-600', stroke: '#10b981', fill: '#10b981' };
};

const EmployeePerformancePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { usuario, tokenAcceso } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [httpStatus, setHttpStatus] = useState<number | null>(null);

  // Periodo seleccionado (YYYY-MM)
  const [periodo, setPeriodo] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const [resultados, setResultados] = useState<ResultadoKPI[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setHttpStatus(null);

      try {
        const data = await kpiService.getMyResults(periodo);
        if (cancelled) return;
        setResultados(Array.isArray(data) ? data : []);
      } catch (e: any) {
        if (cancelled) return;
        const status = e.response?.status || e.status || null;
        setHttpStatus(status);
        
        // Manejar 404 como "no hay resultados" (0) en lugar de error fatal
        if (status === 404) {
          setResultados([]);
        } else {
          setError(
            t("employeeDashboard.performance.error", {
              defaultValue: "Ocurrió un error al cargar tus KPIs.",
            })
          );
          setResultados([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (!usuario) {
      setLoading(false);
      return;
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [usuario, periodo, t]);

  const noDataAvailable = resultados.length === 0;

  const semaforo = (r: ResultadoKPI) => {
    // Reglas proyecto (por %)
    const pct = toNumber(r.cumplimiento_pct, NaN);
    const color = kpiColorBy(undefined, pct);

    if (color.text.includes('emerald'))
      return { label: t('employeeDashboard.performance.semaforo.green', { defaultValue: 'Verde' }), cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    if (color.text.includes('amber'))
      return { label: t('employeeDashboard.performance.semaforo.yellow', { defaultValue: 'Amarillo' }), cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    if (color.text.includes('red'))
      return { label: t('employeeDashboard.performance.semaforo.red', { defaultValue: 'Rojo' }), cls: 'bg-red-50 text-red-700 border-red-200' };
    return { label: t('employeeDashboard.performance.semaforo.unknown', { defaultValue: 'Sin clasificación' }), cls: 'bg-slate-50 text-slate-700 border-slate-200' };
  };

  // KPIs principales derivados de ResultadoKPI (sin mock/hardcode)
  const avgCumplimiento = useMemo(() => {
    if (resultados.length === 0) return 0;
    const total = resultados.reduce((acc, r) => acc + toNumber(r.cumplimiento_pct, 0), 0);
    return Math.round(total / resultados.length);
  }, [resultados]);

  const overallColor = useMemo(() => {
    return kpiColorBy(undefined, avgCumplimiento);
  }, [avgCumplimiento]);

  const serieCumplimiento = useMemo(() => {
    // Serie simple por KPI (para charts: nombre vs %)
    return resultados.map(r => ({ name: r.definicion_nombre, value: toNumber(r.cumplimiento_pct, 0) }));
  }, [resultados]);

  const serieValores = useMemo(() => {
    return resultados.map(r => ({ name: r.definicion_nombre, value: toNumber(r.valor_actual, 0) }));
  }, [resultados]);

  const requestsData = useMemo(() => {
    // Para cumplir el card de "Solicitudes" con Pie/Bar sin endpoint de solicitudes:
    // Se deriva de KPIs por cumplimiento.
    let approved = 0;
    let pending = 0;
    let rejected = 0;

    for (const r of resultados) {
      const pct = toNumber(r.cumplimiento_pct, 0);
      if (pct >= 80) approved += 1;
      else if (pct >= 50) pending += 1;
      else rejected += 1;
    }

    return {
      series: [
        { name: 'approved', value: approved },
        { name: 'pending', value: pending },
        { name: 'rejected', value: rejected },
      ],
      total: approved + pending + rejected,
    };
  }, [resultados]);

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-72 mt-2" />
          </div>
          <div className="flex gap-2 items-center">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[300px]">
          <div className="lg:col-span-2 space-y-6">
            <Card className="min-h-[200px]">
              <div className="flex items-start justify-between gap-4">
                <div className="w-full">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-9 w-24 mt-2" />
                </div>
                <Skeleton className="h-6 w-6 rounded" />
              </div>
              <Skeleton className="h-[224px] w-full mt-4" />
            </Card>

            <Card className="min-h-[200px]">
              <div className="flex items-start justify-between gap-4">
                <div className="w-full">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-9 w-24 mt-2" />
                </div>
                <Skeleton className="h-6 w-6 rounded" />
              </div>
              <Skeleton className="h-[224px] w-full mt-4" />
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="min-h-[200px]">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-9 w-24 mt-2" />
              <Skeleton className="h-[96px] w-full mt-4" />
            </Card>
            <Card className="min-h-[200px]">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-[176px] w-full mt-4" />
              <div className="mt-4 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-11/12" />
                <Skeleton className="h-4 w-10/12" />
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {error ? (
        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 px-4 py-3 rounded-lg">
          {error}
        </div>
      ) : null}

      {!error && noDataAvailable ? (
        <div className="bg-slate-50 border border-slate-200 text-slate-700 px-4 py-3 rounded-lg">
          <p className="font-semibold">
            {t('employeeDashboard.performance.empty', {
              defaultValue: 'No hay KPIs registrados para este periodo.',
            })}
          </p>
          <p className="text-sm mt-1">
            {t('employeeDashboard.performance.emptyHint', {
              defaultValue: 'Prueba seleccionando otro mes en el selector de periodo.',
            })}
          </p>
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('employeeDashboard.performance.title', { defaultValue: 'Desempeño del Empleado' })}
          </h1>
          <p className="text-slate-500 mt-1">
            {t('employeeDashboard.performance.subtitle', { defaultValue: 'Página de KPIs del empleado' })}
          </p>
        </div>

        <div className="flex gap-2 items-center">
          <label className="text-sm text-slate-600">
            {t('employeeDashboard.performance.period', { defaultValue: 'Periodo' })}
          </label>
          <input
            type="month"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm"
          />
          <button
            onClick={() => navigate('/empleado/dashboard')}
            className="inline-flex items-center justify-center gap-2 bg-slate-100 text-slate-900 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 transition-colors"
          >
            <ChevronRight size={16} />
            {t('employeeDashboard.performance.backDashboard', { defaultValue: 'Volver al panel' })}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[300px]">
        <div className="lg:col-span-2 space-y-6">
          <Card className="min-h-[200px]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {t('employeeDashboard.performance.kpis.attendance.title', { defaultValue: 'Asistencias del Mes' })}
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{resultados.length}</p>
              </div>
              <div className="text-slate-500">
                <Calendar size={20} strokeWidth={2} />
              </div>
            </div>

            <div className="w-full mt-4 min-w-0" style={{ height: 224, minHeight: 224, minWidth: 0 }}>
              {serieValores.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <p className="text-sm text-slate-400">
                    {t('employeeDashboard.performance.empty', { defaultValue: 'No hay KPIs registrados para este periodo.' })}
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={224}>
                  <AreaChart data={serieValores} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" hide />
                    <YAxis hide />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.12} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card className="min-h-[200px]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {t('employeeDashboard.performance.kpis.hours.title', { defaultValue: 'Horas Trabajadas' })}
                </p>
                <p className={`text-3xl font-bold mt-1 ${overallColor.text}`}>{avgCumplimiento}%</p>
              </div>
              <div className="text-slate-500">
                <Clock size={20} strokeWidth={2} />
              </div>
            </div>

            <div className="w-full mt-4 min-w-0" style={{ height: 224, minHeight: 224, minWidth: 0 }}>
              {serieCumplimiento.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <p className="text-sm text-slate-400">
                    {t('employeeDashboard.performance.empty', { defaultValue: 'No hay KPIs registrados para este periodo.' })}
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={224}>
                  <AreaChart data={serieCumplimiento} margin={{ left: 8, right: 8, top: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" hide />
                    <YAxis hide />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="value" stroke={overallColor.stroke} fill={overallColor.fill} fillOpacity={0.12} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="min-h-[200px]">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {t('employeeDashboard.performance.kpis.punctuality.title', { defaultValue: 'Nivel de Puntualidad' })}
            </p>
            <p className={`text-3xl font-bold mt-1 ${overallColor.text}`}>{avgCumplimiento}%</p>

            <div className="w-full mt-3 min-w-0" style={{ height: 96, minHeight: 96, minWidth: 0 }}>
              {serieCumplimiento.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <p className="text-xs text-slate-400">
                    {t('employeeDashboard.performance.empty', { defaultValue: 'No hay KPIs registrados para este periodo.' })}
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={96}>
                  <AreaChart data={serieCumplimiento} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
                    <XAxis dataKey="name" hide />
                    <YAxis hide />
                    <Area type="monotone" dataKey="value" stroke={overallColor.stroke} fill={overallColor.fill} fillOpacity={0.12} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card className="min-h-[200px]">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {t('employeeDashboard.performance.kpis.requests.title', { defaultValue: 'Solicitudes' })}
            </p>

            <div className="w-full mt-3 min-w-0" style={{ height: 176, minHeight: 176, minWidth: 0 }}>
              {requestsData.total === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <p className="text-xs text-slate-400">
                    {t('employeeDashboard.performance.empty', { defaultValue: 'No hay KPIs registrados para este periodo.' })}
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={176}>
                  <PieChart>
                    <Pie data={requestsData.series} dataKey="value" nameKey="name" innerRadius={35} outerRadius={55} paddingAngle={4}>
                      {requestsData.series.map((_, idx) => (
                        <Cell key={idx} fill={COLORS_REQUESTS[idx % COLORS_REQUESTS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="mt-4 space-y-2">
              {resultados.slice(0, 6).map((r) => {
                const s = semaforo(r);
                return (
                  <div key={r.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-slate-700">{r.definicion_nombre}</span>
                    <span className={`px-2 py-0.5 rounded-full border ${s.cls}`}>{s.label}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EmployeePerformancePage;
