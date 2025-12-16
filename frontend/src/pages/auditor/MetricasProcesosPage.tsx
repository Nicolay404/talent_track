/**
 * Página de Métricas de Procesos para Auditor.
 * Permite analizar el desempeño de procesos internos (permisos, vacaciones, fichajes).
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ClipboardCheck,
  Clock,
  RefreshCw,
  Filter,
  BarChart3,
  FileDown,
  Play,
  CheckCircle,
  XCircle,
  PauseCircle,
} from 'lucide-react';
import { servicioMetricasProcesos } from '../../services/serviciosExtendidos';

interface MetricaProceso {
  id: number;
  proceso: string;
  proceso_display: string;
  periodo: string;
  tiempo_promedio_dias: number;
  tiempo_minimo_dias: number;
  tiempo_maximo_dias: number;
  tiempo_objetivo_dias: number;
  total_solicitudes: number;
  solicitudes_aprobadas: number;
  solicitudes_rechazadas: number;
  solicitudes_pendientes: number;
  porcentaje_cumplimiento: number;
  porcentaje_dentro_tiempo: number;
  unidad_nombre: string;
}

const procesoColors: Record<string, string> = {
  permisos: 'bg-blue-100 text-blue-800 border-blue-200',
  vacaciones: 'bg-green-100 text-green-800 border-green-200',
  fichajes: 'bg-purple-100 text-purple-800 border-purple-200',
  horas_extra: 'bg-orange-100 text-orange-800 border-orange-200',
  evaluaciones: 'bg-pink-100 text-pink-800 border-pink-200',
  incidencias: 'bg-red-100 text-red-800 border-red-200',
};

const procesoIcons: Record<string, React.ReactNode> = {
  permisos: <ClipboardCheck className="h-6 w-6" />,
  vacaciones: <ClipboardCheck className="h-6 w-6" />,
  fichajes: <Clock className="h-6 w-6" />,
  horas_extra: <Clock className="h-6 w-6" />,
  evaluaciones: <BarChart3 className="h-6 w-6" />,
  incidencias: <XCircle className="h-6 w-6" />,
};

export default function MetricasProcesosPage() {
  const { t } = useTranslation();
  const [metricas, setMetricas] = useState<MetricaProceso[]>([]);
  const [procesos, setProcesos] = useState<{ value: string; label: string }[]>([]);
  const [resumen, setResumen] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [filtroProceso, setFiltroProceso] = useState('');
  const [filtroPeriodo, setFiltroPeriodo] = useState(() => {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
  });

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [listaMetricas, listaProcesos, resumenData] = await Promise.all([
        servicioMetricasProcesos.listar({
          proceso: filtroProceso || undefined,
          periodo: filtroPeriodo || undefined,
        }),
        servicioMetricasProcesos.procesos(),
        servicioMetricasProcesos.resumen(filtroPeriodo),
      ]);
      setMetricas(listaMetricas);
      setProcesos(listaProcesos);
      setResumen(resumenData);
    } catch (error) {
      console.error('Error cargando métricas:', error);
    } finally {
      setLoading(false);
    }
  }, [filtroProceso, filtroPeriodo]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const generarMetricas = async () => {
    setGenerando(true);
    try {
      await servicioMetricasProcesos.generar({
        periodo: filtroPeriodo,
        procesos: filtroProceso ? [filtroProceso] : undefined,
      });
      cargarDatos();
    } catch (error) {
      console.error('Error generando métricas:', error);
    } finally {
      setGenerando(false);
    }
  };

  const getCumplimientoColor = (porcentaje: number) => {
    if (porcentaje >= 90) return 'text-green-600';
    if (porcentaje >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getCumplimientoBg = (porcentaje: number) => {
    if (porcentaje >= 90) return 'bg-green-500';
    if (porcentaje >= 70) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardCheck className="h-8 w-8 text-blue-600" />
            {t('auditor.metrics.title', 'Métricas de Procesos')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('auditor.metrics.subtitle', 'Analiza el desempeño de los procesos internos')}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={generarMetricas}
            disabled={generando}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
          >
            <Play className="h-5 w-5" />
            {generando
              ? t('auditor.metrics.generating', 'Generando...')
              : t('auditor.metrics.generate', 'Generar Métricas')}
          </button>
          <button
            onClick={cargarDatos}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <RefreshCw className="h-5 w-5" />
            {t('common.refresh', 'Actualizar')}
          </button>
        </div>
      </div>

      {/* Resumen General */}
      {resumen && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            {t('auditor.metrics.summaryFor', 'Resumen para')} {resumen.periodo}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <p className="text-sm text-gray-500">{t('auditor.metrics.totalProcesses', 'Procesos Analizados')}</p>
              <p className="text-3xl font-bold text-gray-900">{resumen.total_procesos}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">{t('auditor.metrics.avgTime', 'Tiempo Promedio General')}</p>
              <p className="text-3xl font-bold text-blue-600">
                {resumen.promedios?.tiempo_promedio_general?.toFixed(1) || 0} {t('auditor.metrics.days', 'días')}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-500">{t('auditor.metrics.avgCompliance', 'Cumplimiento Promedio')}</p>
              <p className={`text-3xl font-bold ${getCumplimientoColor(resumen.promedios?.cumplimiento_promedio || 0)}`}>
                {resumen.promedios?.cumplimiento_promedio?.toFixed(1) || 0}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap items-center gap-4">
          <Filter className="h-5 w-5 text-gray-500" />
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t('auditor.metrics.period', 'Período')}
            </label>
            <input
              type="month"
              value={filtroPeriodo}
              onChange={(e) => setFiltroPeriodo(e.target.value)}
              className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              {t('auditor.metrics.process', 'Proceso')}
            </label>
            <select
              value={filtroProceso}
              onChange={(e) => setFiltroProceso(e.target.value)}
              className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">{t('auditor.metrics.allProcesses', 'Todos los procesos')}</option>
              {procesos.map((proc) => (
                <option key={proc.value} value={proc.value}>
                  {proc.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Métricas por Proceso */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {metricas.map((metrica) => (
          <div
            key={metrica.id}
            className={`bg-white rounded-lg shadow overflow-hidden border-l-4 ${
              procesoColors[metrica.proceso]?.split(' ')[2] || 'border-gray-200'
            }`}
          >
            <div className="p-5">
              {/* Encabezado */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${procesoColors[metrica.proceso] || 'bg-gray-100'}`}>
                    {procesoIcons[metrica.proceso]}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{metrica.proceso_display}</h3>
                    <p className="text-sm text-gray-500">{metrica.periodo}</p>
                  </div>
                </div>
              </div>

              {/* Tiempos */}
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">{t('auditor.metrics.avgTime', 'Tiempo Promedio')}</p>
                  <p className="text-xl font-bold text-gray-900">
                    {metrica.tiempo_promedio_dias.toFixed(1)}d
                  </p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">{t('auditor.metrics.minTime', 'Mínimo')}</p>
                  <p className="text-xl font-bold text-green-600">
                    {metrica.tiempo_minimo_dias}d
                  </p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500">{t('auditor.metrics.maxTime', 'Máximo')}</p>
                  <p className="text-xl font-bold text-red-600">
                    {metrica.tiempo_maximo_dias}d
                  </p>
                </div>
              </div>

              {/* Solicitudes */}
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">{t('auditor.metrics.requests', 'Solicitudes')}</span>
                  <span className="font-medium">{metrica.total_solicitudes} {t('auditor.metrics.total', 'total')}</span>
                </div>
                <div className="flex gap-2">
                  <div className="flex items-center gap-1">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-sm text-green-600">{metrica.solicitudes_aprobadas}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <XCircle className="h-4 w-4 text-red-600" />
                    <span className="text-sm text-red-600">{metrica.solicitudes_rechazadas}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <PauseCircle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm text-yellow-600">{metrica.solicitudes_pendientes}</span>
                  </div>
                </div>
              </div>

              {/* Barras de Progreso */}
              <div className="space-y-3">
                {/* Cumplimiento */}
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{t('auditor.metrics.compliance', 'Cumplimiento')}</span>
                    <span className={`font-medium ${getCumplimientoColor(metrica.porcentaje_cumplimiento)}`}>
                      {metrica.porcentaje_cumplimiento.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getCumplimientoBg(metrica.porcentaje_cumplimiento)} rounded-full transition-all`}
                      style={{ width: `${Math.min(metrica.porcentaje_cumplimiento, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Dentro del Tiempo */}
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">
                      {t('auditor.metrics.onTime', 'Dentro del tiempo')}
                      {metrica.tiempo_objetivo_dias > 0 && (
                        <span className="text-xs text-gray-400 ml-1">
                          (objetivo: {metrica.tiempo_objetivo_dias}d)
                        </span>
                      )}
                    </span>
                    <span className={`font-medium ${getCumplimientoColor(metrica.porcentaje_dentro_tiempo)}`}>
                      {metrica.porcentaje_dentro_tiempo.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getCumplimientoBg(metrica.porcentaje_dentro_tiempo)} rounded-full transition-all`}
                      style={{ width: `${Math.min(metrica.porcentaje_dentro_tiempo, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {metricas.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <ClipboardCheck className="h-12 w-12 text-gray-400 mx-auto" />
          <p className="mt-4 text-gray-500">
            {t('auditor.metrics.noMetrics', 'No hay métricas para el período seleccionado')}
          </p>
          <button
            onClick={generarMetricas}
            disabled={generando}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Play className="h-5 w-5" />
            {t('auditor.metrics.generateNow', 'Generar Ahora')}
          </button>
        </div>
      )}
    </div>
  );
}
