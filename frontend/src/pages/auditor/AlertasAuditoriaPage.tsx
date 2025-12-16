/**
 * Página de Alertas de Auditoría para Auditor.
 * Permite visualizar, revisar y resolver alertas de anomalías en procesos.
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BellRing,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
  Filter,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { servicioAlertasAuditoria } from '../../services/serviciosExtendidos';

interface Alerta {
  id: number;
  tipo: string;
  tipo_display: string;
  severidad: string;
  severidad_display: string;
  titulo: string;
  descripcion: string;
  estado: string;
  estado_display: string;
  kpi_afectado_nombre: string;
  unidad_afectada_nombre: string;
  valor_detectado: string;
  valor_esperado: string;
  desviacion: string;
  detectada_el: string;
  revisada_por_nombre: string;
  revisada_el: string;
  resolucion: string;
  resuelta_el: string;
}

const severidadColors: Record<string, string> = {
  critica: 'bg-red-100 text-red-800 border-red-200',
  alta: 'bg-orange-100 text-orange-800 border-orange-200',
  media: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  baja: 'bg-blue-100 text-blue-800 border-blue-200',
};

const estadoColors: Record<string, string> = {
  nueva: 'bg-red-100 text-red-800',
  en_revision: 'bg-yellow-100 text-yellow-800',
  resuelta: 'bg-green-100 text-green-800',
  descartada: 'bg-gray-100 text-gray-800',
};

const severidadIcons: Record<string, React.ReactNode> = {
  critica: <ShieldAlert className="h-5 w-5 text-red-600" />,
  alta: <AlertTriangle className="h-5 w-5 text-orange-600" />,
  media: <AlertTriangle className="h-5 w-5 text-yellow-600" />,
  baja: <BellRing className="h-5 w-5 text-blue-600" />,
};

export default function AlertasAuditoriaPage() {
  const { t } = useTranslation();
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [tipos, setTipos] = useState<{ value: string; label: string }[]>([]);
  const [resumen, setResumen] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroSeveridad, setFiltroSeveridad] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [alertaSeleccionada, setAlertaSeleccionada] = useState<Alerta | null>(null);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [accion, setAccion] = useState<'revisar' | 'resolver' | 'descartar'>('revisar');
  const [resolucion, setResolucion] = useState('');
  const [procesando, setProcesando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [listaAlertas, listaTipos, resumenData] = await Promise.all([
        servicioAlertasAuditoria.listar({
          tipo: filtroTipo || undefined,
          severidad: filtroSeveridad || undefined,
          estado: filtroEstado || undefined,
        }),
        servicioAlertasAuditoria.tipos(),
        servicioAlertasAuditoria.resumen(),
      ]);
      setAlertas(listaAlertas);
      setTipos(listaTipos);
      setResumen(resumenData);
    } catch (error) {
      console.error('Error cargando alertas:', error);
    } finally {
      setLoading(false);
    }
  }, [filtroTipo, filtroSeveridad, filtroEstado]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirModalAccion = (alerta: Alerta, accionTipo: 'revisar' | 'resolver' | 'descartar') => {
    setAlertaSeleccionada(alerta);
    setAccion(accionTipo);
    setResolucion('');
    setMostrarModal(true);
  };

  const ejecutarAccion = async () => {
    if (!alertaSeleccionada) return;
    setProcesando(true);
    try {
      await servicioAlertasAuditoria.revisar(alertaSeleccionada.id, {
        accion,
        resolucion: resolucion || undefined,
      });
      setMostrarModal(false);
      cargarDatos();
    } catch (error) {
      console.error('Error procesando alerta:', error);
    } finally {
      setProcesando(false);
    }
  };

  const formatFecha = (fecha: string) => {
    if (!fecha) return '—';
    return new Date(fecha).toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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
            <BellRing className="h-8 w-8 text-red-600" />
            {t('auditor.alerts.title', 'Alertas de Auditoría')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('auditor.alerts.subtitle', 'Monitorea y gestiona anomalías detectadas en los procesos')}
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
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg shadow p-4 text-center">
            <p className="text-sm text-gray-500">{t('auditor.alerts.total', 'Total')}</p>
            <p className="text-2xl font-bold text-gray-900">{resumen.total}</p>
          </div>
          <div className="bg-red-50 rounded-lg shadow p-4 text-center border border-red-200">
            <p className="text-sm text-red-600">{t('auditor.alerts.new', 'Nuevas')}</p>
            <p className="text-2xl font-bold text-red-600">{resumen.por_estado?.nueva || 0}</p>
          </div>
          <div className="bg-yellow-50 rounded-lg shadow p-4 text-center border border-yellow-200">
            <p className="text-sm text-yellow-600">{t('auditor.alerts.inReview', 'En Revisión')}</p>
            <p className="text-2xl font-bold text-yellow-600">{resumen.por_estado?.en_revision || 0}</p>
          </div>
          <div className="bg-green-50 rounded-lg shadow p-4 text-center border border-green-200">
            <p className="text-sm text-green-600">{t('auditor.alerts.resolved', 'Resueltas')}</p>
            <p className="text-2xl font-bold text-green-600">{resumen.por_estado?.resuelta || 0}</p>
          </div>
          <div className="bg-blue-50 rounded-lg shadow p-4 text-center border border-blue-200">
            <p className="text-sm text-blue-600">{t('auditor.alerts.today', 'Hoy')}</p>
            <p className="text-2xl font-bold text-blue-600">{resumen.nuevas_hoy || 0}</p>
          </div>
        </div>
      )}

      {/* Resumen por Severidad */}
      {resumen && (
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">
            {t('auditor.alerts.bySeverity', 'Por Severidad')}
          </h3>
          <div className="flex flex-wrap gap-4">
            {['critica', 'alta', 'media', 'baja'].map((sev) => (
              <div
                key={sev}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${severidadColors[sev]}`}
              >
                {severidadIcons[sev]}
                <span className="font-medium capitalize">{sev}</span>
                <span className="font-bold">{resumen.por_severidad?.[sev] || 0}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap items-center gap-4">
          <Filter className="h-5 w-5 text-gray-500" />
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('auditor.alerts.allTypes', 'Todos los tipos')}</option>
            {tipos.map((tipo) => (
              <option key={tipo.value} value={tipo.value}>
                {tipo.label}
              </option>
            ))}
          </select>
          <select
            value={filtroSeveridad}
            onChange={(e) => setFiltroSeveridad(e.target.value)}
            className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('auditor.alerts.allSeverities', 'Todas las severidades')}</option>
            <option value="critica">{t('auditor.alerts.critical', 'Crítica')}</option>
            <option value="alta">{t('auditor.alerts.high', 'Alta')}</option>
            <option value="media">{t('auditor.alerts.medium', 'Media')}</option>
            <option value="baja">{t('auditor.alerts.low', 'Baja')}</option>
          </select>
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('auditor.alerts.allStatuses', 'Todos los estados')}</option>
            <option value="nueva">{t('auditor.alerts.new', 'Nueva')}</option>
            <option value="en_revision">{t('auditor.alerts.inReview', 'En Revisión')}</option>
            <option value="resuelta">{t('auditor.alerts.resolved', 'Resuelta')}</option>
            <option value="descartada">{t('auditor.alerts.dismissed', 'Descartada')}</option>
          </select>
        </div>
      </div>

      {/* Lista de Alertas */}
      <div className="space-y-4">
        {alertas.map((alerta) => (
          <div
            key={alerta.id}
            className={`bg-white rounded-lg shadow border-l-4 ${
              severidadColors[alerta.severidad]?.split(' ')[2] || 'border-gray-200'
            } hover:shadow-lg transition`}
          >
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className={`p-2 rounded-lg ${severidadColors[alerta.severidad]}`}>
                    {severidadIcons[alerta.severidad]}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${estadoColors[alerta.estado]}`}>
                        {alerta.estado_display}
                      </span>
                      <span className="text-xs text-gray-500">{alerta.tipo_display}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{alerta.titulo}</h3>
                    <p className="text-sm text-gray-600 mt-1">{alerta.descripcion}</p>
                  </div>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {formatFecha(alerta.detectada_el)}
                  </div>
                </div>
              </div>

              {/* Detalles de la desviación */}
              {(alerta.valor_detectado || alerta.valor_esperado) && (
                <div className="mt-4 grid grid-cols-3 gap-4 bg-gray-50 rounded-lg p-3">
                  <div className="text-center">
                    <p className="text-xs text-gray-500">{t('auditor.alerts.detected', 'Detectado')}</p>
                    <p className="text-lg font-bold text-red-600">{alerta.valor_detectado || '—'}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">{t('auditor.alerts.expected', 'Esperado')}</p>
                    <p className="text-lg font-bold text-blue-600">{alerta.valor_esperado || '—'}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500">{t('auditor.alerts.deviation', 'Desviación')}</p>
                    <p className="text-lg font-bold text-orange-600">{alerta.desviacion || '—'}</p>
                  </div>
                </div>
              )}

              {/* Información adicional */}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                {alerta.kpi_afectado_nombre && (
                  <span>KPI: <strong>{alerta.kpi_afectado_nombre}</strong></span>
                )}
                {alerta.unidad_afectada_nombre && (
                  <span>Unidad: <strong>{alerta.unidad_afectada_nombre}</strong></span>
                )}
                {alerta.revisada_por_nombre && (
                  <span>Revisado por: <strong>{alerta.revisada_por_nombre}</strong></span>
                )}
              </div>

              {/* Resolución si existe */}
              {alerta.resolucion && (
                <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm text-green-800">
                    <strong>{t('auditor.alerts.resolution', 'Resolución')}:</strong> {alerta.resolucion}
                  </p>
                </div>
              )}

              {/* Acciones */}
              {alerta.estado !== 'resuelta' && alerta.estado !== 'descartada' && (
                <div className="mt-4 flex gap-2">
                  {alerta.estado === 'nueva' && (
                    <button
                      onClick={() => abrirModalAccion(alerta, 'revisar')}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg hover:bg-yellow-200 transition"
                    >
                      <Eye className="h-4 w-4" />
                      {t('auditor.alerts.review', 'Revisar')}
                    </button>
                  )}
                  <button
                    onClick={() => abrirModalAccion(alerta, 'resolver')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 transition"
                  >
                    <CheckCircle className="h-4 w-4" />
                    {t('auditor.alerts.resolve', 'Resolver')}
                  </button>
                  <button
                    onClick={() => abrirModalAccion(alerta, 'descartar')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                  >
                    <XCircle className="h-4 w-4" />
                    {t('auditor.alerts.dismiss', 'Descartar')}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {alertas.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <CheckCircle className="h-12 w-12 text-green-400 mx-auto" />
          <p className="mt-4 text-gray-500">
            {t('auditor.alerts.noAlerts', 'No hay alertas que coincidan con los filtros')}
          </p>
        </div>
      )}

      {/* Modal de Acción */}
      {mostrarModal && alertaSeleccionada && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                {accion === 'revisar' && <Eye className="h-6 w-6 text-yellow-600" />}
                {accion === 'resolver' && <CheckCircle className="h-6 w-6 text-green-600" />}
                {accion === 'descartar' && <XCircle className="h-6 w-6 text-gray-600" />}
                {accion === 'revisar' && t('auditor.alerts.reviewAlert', 'Revisar Alerta')}
                {accion === 'resolver' && t('auditor.alerts.resolveAlert', 'Resolver Alerta')}
                {accion === 'descartar' && t('auditor.alerts.dismissAlert', 'Descartar Alerta')}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{alertaSeleccionada.titulo}</p>

              {(accion === 'resolver' || accion === 'descartar') && (
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700">
                    {accion === 'resolver'
                      ? t('auditor.alerts.resolutionDetails', 'Detalles de la resolución')
                      : t('auditor.alerts.dismissReason', 'Motivo del descarte')}
                  </label>
                  <textarea
                    value={resolucion}
                    onChange={(e) => setResolucion(e.target.value)}
                    rows={4}
                    className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    placeholder={
                      accion === 'resolver'
                        ? t('auditor.alerts.resolutionPlaceholder', 'Describe las acciones tomadas...')
                        : t('auditor.alerts.dismissPlaceholder', 'Explica por qué se descarta...')
                    }
                  />
                </div>
              )}

              {accion === 'revisar' && (
                <p className="mt-6 text-sm text-gray-600">
                  {t(
                    'auditor.alerts.reviewConfirm',
                    'Esta alerta será marcada como "En Revisión". Podrás resolverla o descartarla posteriormente.'
                  )}
                </p>
              )}

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setMostrarModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  {t('common.cancel', 'Cancelar')}
                </button>
                <button
                  onClick={ejecutarAccion}
                  disabled={procesando}
                  className={`flex-1 px-4 py-2 text-white rounded-lg transition disabled:opacity-50 ${
                    accion === 'resolver'
                      ? 'bg-green-600 hover:bg-green-700'
                      : accion === 'descartar'
                      ? 'bg-gray-600 hover:bg-gray-700'
                      : 'bg-yellow-600 hover:bg-yellow-700'
                  }`}
                >
                  {procesando ? t('common.processing', 'Procesando...') : t('common.confirm', 'Confirmar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
