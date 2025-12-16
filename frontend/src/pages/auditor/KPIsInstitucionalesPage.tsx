/**
 * Página de KPIs Institucionales para Auditor.
 * Permite visualizar, analizar tendencias y registrar mediciones de KPIs.
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Plus,
  Filter,
  PieChart,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';
import { servicioKPIsInstitucionales } from '../../services/serviciosExtendidos';

interface KPI {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  categoria_display: string;
  tipo_medicion: string;
  tipo_medicion_display: string;
  unidad_medida: string;
  valor_objetivo: number;
  umbral_alerta: number;
  umbral_critico: number;
  es_mayor_mejor: boolean;
  activo: boolean;
  ultima_medicion: any;
  tendencia: string;
}

interface Medicion {
  id: number;
  periodo: string;
  valor: number;
  valor_anterior: number | null;
  variacion: number | null;
  estado: string;
  notas: string;
}

const estadoColors: Record<string, string> = {
  optimo: 'bg-green-100 text-green-800',
  alerta: 'bg-yellow-100 text-yellow-800',
  critico: 'bg-red-100 text-red-800',
};

const estadoIcons: Record<string, React.ReactNode> = {
  optimo: <CheckCircle className="h-5 w-5 text-green-600" />,
  alerta: <AlertTriangle className="h-5 w-5 text-yellow-600" />,
  critico: <AlertTriangle className="h-5 w-5 text-red-600" />,
};

export default function KPIsInstitucionalesPage() {
  const { t } = useTranslation();
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [categorias, setCategorias] = useState<{ value: string; label: string }[]>([]);
  const [resumen, setResumen] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [kpiSeleccionado, setKpiSeleccionado] = useState<KPI | null>(null);
  const [tendencia, setTendencia] = useState<{ kpi: KPI; mediciones: Medicion[] } | null>(null);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [formMedicion, setFormMedicion] = useState({ valor: '', periodo: '', notas: '' });
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [listaKpis, listaCategorias, resumenData] = await Promise.all([
        servicioKPIsInstitucionales.listar({ categoria: filtroCategoria || undefined }),
        servicioKPIsInstitucionales.categorias(),
        servicioKPIsInstitucionales.resumen(),
      ]);
      setKpis(listaKpis);
      setCategorias(listaCategorias);
      setResumen(resumenData);
    } catch (error) {
      console.error('Error cargando KPIs:', error);
    } finally {
      setLoading(false);
    }
  }, [filtroCategoria]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const verTendencia = async (kpi: KPI) => {
    try {
      const data = await servicioKPIsInstitucionales.tendencia(kpi.id, 12);
      setTendencia(data);
      setKpiSeleccionado(kpi);
    } catch (error) {
      console.error('Error cargando tendencia:', error);
    }
  };

  const abrirModalMedicion = (kpi: KPI) => {
    setKpiSeleccionado(kpi);
    const hoy = new Date();
    setFormMedicion({
      valor: '',
      periodo: `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`,
      notas: '',
    });
    setMostrarModal(true);
  };

  const registrarMedicion = async () => {
    if (!kpiSeleccionado || !formMedicion.valor) return;
    setGuardando(true);
    try {
      await servicioKPIsInstitucionales.registrarMedicion(kpiSeleccionado.id, {
        valor: parseFloat(formMedicion.valor),
        periodo: formMedicion.periodo,
        notas: formMedicion.notas,
      });
      setMostrarModal(false);
      cargarDatos();
    } catch (error) {
      console.error('Error registrando medición:', error);
    } finally {
      setGuardando(false);
    }
  };

  const getTendenciaIcon = (tendencia: string) => {
    if (tendencia === 'up') {
      return <TrendingUp className="h-5 w-5 text-green-600" />;
    } else if (tendencia === 'down') {
      return <TrendingDown className="h-5 w-5 text-red-600" />;
    }
    return <span className="text-gray-400">—</span>;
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
            <BarChart3 className="h-8 w-8 text-blue-600" />
            {t('auditor.kpis.title', 'KPIs Institucionales')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('auditor.kpis.subtitle', 'Monitorea el desempeño organizacional con indicadores clave')}
          </p>
        </div>
        <button
          onClick={cargarDatos}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <RefreshCw className="h-5 w-5" />
          {t('common.refresh', 'Actualizar')}
        </button>
      </div>

      {/* Resumen */}
      {resumen && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <PieChart className="h-10 w-10 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">{t('auditor.kpis.total', 'Total KPIs')}</p>
                <p className="text-2xl font-bold text-gray-900">{resumen.total_kpis}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-10 w-10 text-green-600" />
              <div>
                <p className="text-sm text-gray-500">{t('auditor.kpis.optimo', 'Óptimos')}</p>
                <p className="text-2xl font-bold text-green-600">{resumen.estado_general?.optimo || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-10 w-10 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-500">{t('auditor.kpis.alerta', 'En Alerta')}</p>
                <p className="text-2xl font-bold text-yellow-600">{resumen.estado_general?.alerta || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-10 w-10 text-red-600" />
              <div>
                <p className="text-sm text-gray-500">{t('auditor.kpis.critico', 'Críticos')}</p>
                <p className="text-2xl font-bold text-red-600">{resumen.estado_general?.critico || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-4">
          <Filter className="h-5 w-5 text-gray-500" />
          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('auditor.kpis.allCategories', 'Todas las categorías')}</option>
            {categorias.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista de KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.id}
            className="bg-white rounded-lg shadow hover:shadow-lg transition p-5"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">
                    {kpi.codigo}
                  </span>
                  <span className="text-xs text-gray-500">{kpi.categoria_display}</span>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-gray-900">{kpi.nombre}</h3>
                <p className="text-sm text-gray-500 mt-1">{kpi.descripcion}</p>
              </div>
              <div className="flex items-center gap-2">
                {kpi.ultima_medicion && estadoIcons[kpi.ultima_medicion.estado]}
                {getTendenciaIcon(kpi.tendencia)}
              </div>
            </div>

            {/* Valores */}
            <div className="mt-4 grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xs text-gray-500">{t('auditor.kpis.current', 'Actual')}</p>
                <p className="text-xl font-bold text-gray-900">
                  {kpi.ultima_medicion ? `${kpi.ultima_medicion.valor}${kpi.unidad_medida}` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">{t('auditor.kpis.objective', 'Objetivo')}</p>
                <p className="text-xl font-bold text-blue-600">
                  {kpi.valor_objetivo}{kpi.unidad_medida}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">{t('auditor.kpis.variation', 'Variación')}</p>
                <p className={`text-xl font-bold ${
                  kpi.ultima_medicion?.variacion > 0 ? 'text-green-600' : 
                  kpi.ultima_medicion?.variacion < 0 ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {kpi.ultima_medicion?.variacion 
                    ? `${kpi.ultima_medicion.variacion > 0 ? '+' : ''}${kpi.ultima_medicion.variacion}%`
                    : '—'}
                </p>
              </div>
            </div>

            {/* Estado */}
            {kpi.ultima_medicion && (
              <div className="mt-4">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${estadoColors[kpi.ultima_medicion.estado]}`}>
                  {kpi.ultima_medicion.estado === 'optimo' && t('auditor.kpis.statusOptimal', 'Óptimo')}
                  {kpi.ultima_medicion.estado === 'alerta' && t('auditor.kpis.statusAlert', 'En Alerta')}
                  {kpi.ultima_medicion.estado === 'critico' && t('auditor.kpis.statusCritical', 'Crítico')}
                </span>
              </div>
            )}

            {/* Acciones */}
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => verTendencia(kpi)}
                className="flex-1 inline-flex justify-center items-center gap-2 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
              >
                <TrendingUp className="h-4 w-4" />
                {t('auditor.kpis.viewTrend', 'Ver Tendencia')}
              </button>
              <button
                onClick={() => abrirModalMedicion(kpi)}
                className="flex-1 inline-flex justify-center items-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <Plus className="h-4 w-4" />
                {t('auditor.kpis.addMeasurement', 'Registrar')}
              </button>
            </div>
          </div>
        ))}
      </div>

      {kpis.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <BarChart3 className="h-12 w-12 text-gray-400 mx-auto" />
          <p className="mt-4 text-gray-500">{t('auditor.kpis.noKpis', 'No hay KPIs configurados')}</p>
        </div>
      )}

      {/* Modal Tendencia */}
      {tendencia && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[80vh] overflow-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-blue-600" />
                {t('auditor.kpis.trendFor', 'Tendencia de')} {tendencia.kpi.nombre}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{tendencia.kpi.descripcion}</p>

              <div className="mt-6 overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        {t('auditor.kpis.period', 'Período')}
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                        {t('auditor.kpis.value', 'Valor')}
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                        {t('auditor.kpis.variation', 'Variación')}
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                        {t('auditor.kpis.status', 'Estado')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {tendencia.mediciones.map((med) => (
                      <tr key={med.id}>
                        <td className="px-4 py-3 text-sm text-gray-900">{med.periodo}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-right">
                          {med.valor}{tendencia.kpi.unidad_medida}
                        </td>
                        <td className={`px-4 py-3 text-sm text-right ${
                          med.variacion && med.variacion > 0 ? 'text-green-600' :
                          med.variacion && med.variacion < 0 ? 'text-red-600' : 'text-gray-500'
                        }`}>
                          {med.variacion ? `${med.variacion > 0 ? '+' : ''}${med.variacion}%` : '—'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex px-2 py-1 text-xs rounded-full ${estadoColors[med.estado]}`}>
                            {med.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setTendencia(null)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  {t('common.close', 'Cerrar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Registrar Medición */}
      {mostrarModal && kpiSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900">
                {t('auditor.kpis.registerMeasurement', 'Registrar Medición')}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {kpiSeleccionado.nombre} ({kpiSeleccionado.codigo})
              </p>

              <div className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t('auditor.kpis.period', 'Período')}
                  </label>
                  <input
                    type="month"
                    value={formMedicion.periodo}
                    onChange={(e) => setFormMedicion({ ...formMedicion, periodo: e.target.value })}
                    className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t('auditor.kpis.value', 'Valor')} ({kpiSeleccionado.unidad_medida})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formMedicion.valor}
                    onChange={(e) => setFormMedicion({ ...formMedicion, valor: e.target.value })}
                    className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    placeholder={`Objetivo: ${kpiSeleccionado.valor_objetivo}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t('auditor.kpis.notes', 'Notas')}
                  </label>
                  <textarea
                    value={formMedicion.notas}
                    onChange={(e) => setFormMedicion({ ...formMedicion, notas: e.target.value })}
                    rows={3}
                    className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setMostrarModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  {t('common.cancel', 'Cancelar')}
                </button>
                <button
                  onClick={registrarMedicion}
                  disabled={guardando || !formMedicion.valor}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {guardando ? t('common.saving', 'Guardando...') : t('common.save', 'Guardar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
