/**
 * Página para reportes de cumplimiento documental.
 * Muestra el estado de aceptación de documentos por unidad organizacional.
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { servicioCumplimientoDocumental } from '../../services/serviciosExtendidos';

interface ReporteCumplimiento {
  id: string;
  empresa: string;
  unidad: string;
  unidad_nombre: string;
  periodo: string;
  total_documentos: number;
  documentos_obligatorios: number;
  total_empleados: number;
  aceptaciones_requeridas: number;
  aceptaciones_completadas: number;
  porcentaje_cumplimiento: number;
  documentos_pendientes: string[];
  empleados_pendientes: string[];
  generado_el: string;
  generado_por_nombre: string;
}

interface ResumenEmpresa {
  total_unidades: number;
  total_documentos: number;
  total_empleados: number;
  cumplimiento_promedio: number;
  unidades_100: number;
  unidades_bajo_80: number;
}

export default function CumplimientoDocumentalPage() {
  const { t } = useTranslation();
  
  // Estado
  const [reportes, setReportes] = useState<ReporteCumplimiento[]>([]);
  const [resumen, setResumen] = useState<ResumenEmpresa | null>(null);
  const [cargando, setCargando] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Filtros
  const [filtroPeriodo, setFiltroPeriodo] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Cargar datos
  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [reportesData, resumenData] = await Promise.all([
        servicioCumplimientoDocumental.listar({ periodo: filtroPeriodo }),
        servicioCumplimientoDocumental.resumenEmpresa(),
      ]);
      setReportes(reportesData);
      setResumen(resumenData);
    } catch (err) {
      console.error('Error cargando reportes:', err);
      setError(t('errors.loadingReports', 'Error al cargar reportes'));
    } finally {
      setCargando(false);
    }
  }, [filtroPeriodo, t]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // Generar reporte
  const handleGenerarReporte = async () => {
    setGenerando(true);
    try {
      await servicioCumplimientoDocumental.generar({ periodo: filtroPeriodo });
      await cargarDatos();
    } catch (err) {
      console.error('Error generando reporte:', err);
      setError(t('errors.generatingReport', 'Error al generar reporte'));
    } finally {
      setGenerando(false);
    }
  };

  // Calcular color según porcentaje
  const getColorPorcentaje = (porcentaje: number) => {
    if (porcentaje >= 90) return 'text-green-600 bg-green-100 dark:bg-green-900/30';
    if (porcentaje >= 70) return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
    return 'text-red-600 bg-red-100 dark:bg-red-900/30';
  };

  // Generar opciones de periodo
  const opcionesPeriodo = Array.from({ length: 12 }, (_, i) => {
    const date = new Date();
    date.setDate(1); // Importante: evitar problemas con meses de 31 días (como el caso de 2025-03 repetido)
    date.setMonth(date.getMonth() - i);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const label = date.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    return { value, label };
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t('compliance.title', 'Cumplimiento Documental')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {t('compliance.subtitle', 'Monitorea el estado de aceptación de documentos por unidad')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={filtroPeriodo}
            onChange={(e) => setFiltroPeriodo(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                     bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            {opcionesPeriodo.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label.charAt(0).toUpperCase() + op.label.slice(1)}
              </option>
            ))}
          </select>
          <button
            onClick={handleGenerarReporte}
            disabled={generando}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg 
                     hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {generando ? (
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
            {t('compliance.generate', 'Generar Reporte')}
          </button>
        </div>
      </div>

      {/* Tarjetas de resumen */}
      {resumen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('compliance.avgCompliance', 'Cumplimiento Promedio')}
                </p>
                <p className={`text-2xl font-bold ${
                  resumen.cumplimiento_promedio >= 90 ? 'text-green-600' :
                  resumen.cumplimiento_promedio >= 70 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {resumen.cumplimiento_promedio}%
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('compliance.units100', 'Unidades al 100%')}
                </p>
                <p className="text-2xl font-bold text-green-600">{resumen.unidades_100}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('compliance.unitsBelow80', 'Unidades < 80%')}
                </p>
                <p className="text-2xl font-bold text-red-600">{resumen.unidades_bajo_80}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('compliance.totalEmployees', 'Total Empleados')}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{resumen.total_empleados}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabla de reportes */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t('compliance.reportsByUnit', 'Reportes por Unidad Organizacional')}
          </h2>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-red-600">{error}</div>
        ) : reportes.length === 0 ? (
          <div className="p-12 text-center">
            <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="mt-4 text-gray-500 dark:text-gray-400">
              {t('compliance.noReports', 'No hay reportes para este período')}
            </p>
            <button
              onClick={handleGenerarReporte}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              {t('compliance.generateFirst', 'Generar primer reporte')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('compliance.unit', 'Unidad')}
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('compliance.documents', 'Documentos')}
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('compliance.employees', 'Empleados')}
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('compliance.acceptances', 'Aceptaciones')}
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('compliance.compliance', 'Cumplimiento')}
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('compliance.progress', 'Progreso')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {reportes.map((reporte) => (
                  <tr key={`${reporte.unidad}-${reporte.periodo}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {reporte.unidad_nombre}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {t('compliance.generatedOn', 'Generado')}: {new Date(reporte.generado_el).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {reporte.total_documentos}
                      </span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({reporte.documentos_obligatorios} {t('compliance.mandatory', 'obligatorios')})
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {reporte.total_empleados}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {reporte.aceptaciones_completadas} / {reporte.aceptaciones_requeridas}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium ${getColorPorcentaje(reporte.porcentaje_cumplimiento)}`}>
                        {reporte.porcentaje_cumplimiento}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2.5">
                        <div
                          className={`h-2.5 rounded-full ${
                            reporte.porcentaje_cumplimiento >= 90 ? 'bg-green-500' :
                            reporte.porcentaje_cumplimiento >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${reporte.porcentaje_cumplimiento}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
