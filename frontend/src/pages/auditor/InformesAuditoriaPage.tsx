/**
 * Página de Informes de Auditoría para Auditor.
 * Permite generar, visualizar, firmar y descargar informes de auditoría.
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText,
  FileDown,
  Plus,
  RefreshCw,
  Filter,
  Edit,
  Lock,
  BadgeCheck,
  Clock,
  Eye,
  Trash2,
} from 'lucide-react';
import { servicioInformesAuditoria, servicioKPIsInstitucionales } from '../../services/serviciosExtendidos';

interface Informe {
  id: number;
  tipo: string;
  tipo_display: string;
  titulo: string;
  numero_informe: string;
  periodo_inicio: string;
  periodo_fin: string;
  resumen_ejecutivo: string;
  hallazgos: any[];
  recomendaciones: any[];
  conclusiones: string;
  estado: string;
  estado_display: string;
  generado_por_nombre: string;
  generado_el: string;
  firmado_digitalmente: boolean;
  firmado_por_nombre: string;
  firmado_el: string;
  firma_hash: string;
}

const estadoColors: Record<string, string> = {
  borrador: 'bg-gray-100 text-gray-800',
  generado: 'bg-blue-100 text-blue-800',
  firmado: 'bg-green-100 text-green-800',
  archivado: 'bg-purple-100 text-purple-800',
};

const estadoIcons: Record<string, React.ReactNode> = {
  borrador: <Edit className="h-5 w-5" />,
  generado: <FileText className="h-5 w-5" />,
  firmado: <BadgeCheck className="h-5 w-5" />,
  archivado: <Lock className="h-5 w-5" />,
};

export default function InformesAuditoriaPage() {
  const { t } = useTranslation();
  const [informes, setInformes] = useState<Informe[]>([]);
  const [tipos, setTipos] = useState<{ value: string; label: string }[]>([]);
  const [kpis, setKpis] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [mostrarModalGenerar, setMostrarModalGenerar] = useState(false);
  const [mostrarModalFirmar, setMostrarModalFirmar] = useState(false);
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false);
  const [informeSeleccionado, setInformeSeleccionado] = useState<Informe | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [password, setPassword] = useState('');

  const [formInforme, setFormInforme] = useState({
    tipo: 'kpis_mensual',
    titulo: '',
    fecha_inicio: '',
    fecha_fin: '',
    resumen_ejecutivo: '',
    conclusiones: '',
    kpis_incluidos: [] as string[],
    procesos_incluidos: [] as string[],
  });

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [listaInformes, listaTipos, listaKpis] = await Promise.all([
        servicioInformesAuditoria.listar({
          tipo: filtroTipo || undefined,
          estado: filtroEstado || undefined,
        }),
        servicioInformesAuditoria.tipos(),
        servicioKPIsInstitucionales.listar({ activo: true }),
      ]);
      setInformes(listaInformes);
      setTipos(listaTipos);
      setKpis(listaKpis);
    } catch (error) {
      console.error('Error cargando informes:', error);
    } finally {
      setLoading(false);
    }
  }, [filtroTipo, filtroEstado]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirModalGenerar = () => {
    const hoy = new Date();
    const mesAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
    const finMesAnterior = new Date(hoy.getFullYear(), hoy.getMonth(), 0);

    setFormInforme({
      tipo: 'kpis_mensual',
      titulo: `Informe de Auditoría - ${mesAnterior.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}`,
      fecha_inicio: mesAnterior.toISOString().split('T')[0],
      fecha_fin: finMesAnterior.toISOString().split('T')[0],
      resumen_ejecutivo: '',
      conclusiones: '',
      kpis_incluidos: [],
      procesos_incluidos: [],
    });
    setMostrarModalGenerar(true);
  };

  const generarInforme = async () => {
    setProcesando(true);
    try {
      // Preparación de datos con valores por defecto para evitar Error 400
      const datosParaEnviar = {
        ...formInforme,
        resumen_ejecutivo: formInforme.resumen_ejecutivo.trim() || 'Informe generado automáticamente por el sistema.',
        conclusiones: formInforme.conclusiones.trim() || 'Sin conclusiones específicas registradas.',
      };

      console.log('Enviando datos de informe:', datosParaEnviar);
      await servicioInformesAuditoria.generar(datosParaEnviar);
      
      setMostrarModalGenerar(false);
      cargarDatos();
    } catch (error: any) {
      console.error('Error generando informe:', error);
      if (error.response?.data) {
        console.log('Detalles del error (Backend):', error.response.data);
      }
    } finally {
      setProcesando(false);
    }
  };

  const abrirModalFirmar = (informe: Informe) => {
    setInformeSeleccionado(informe);
    setPassword('');
    setMostrarModalFirmar(true);
  };

  const firmarInforme = async () => {
    if (!informeSeleccionado || !password) return;
    setProcesando(true);
    try {
      await servicioInformesAuditoria.firmar(informeSeleccionado.id, password);
      setMostrarModalFirmar(false);
      cargarDatos();
    } catch (error) {
      console.error('Error firmando informe:', error);
      alert(t('auditor.reports.wrongPassword', 'Contraseña incorrecta'));
    } finally {
      setProcesando(false);
    }
  };

  const descargarPdf = async (informe: Informe) => {
    try {
      const blob = await servicioInformesAuditoria.descargarPdf(informe.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${informe.numero_informe}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error descargando PDF:', error);
    }
  };

  const verDetalle = (informe: Informe) => {
    setInformeSeleccionado(informe);
    setMostrarModalDetalle(true);
  };

  const eliminarInforme = async (id: number) => {
    if (!confirm(t('auditor.reports.confirmDelete', '¿Eliminar este informe?'))) return;
    try {
      await servicioInformesAuditoria.eliminar(id);
      cargarDatos();
    } catch (error) {
      console.error('Error eliminando informe:', error);
    }
  };

  const formatFecha = (fecha: string) => {
    if (!fecha) return '—';
    return new Date(fecha).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const toggleKpi = (id: string) => {
    setFormInforme((prev: any) => ({
      ...prev,
      kpis_incluidos: prev.kpis_incluidos.includes(id)
        ? prev.kpis_incluidos.filter((k: string) => k !== id)
        : [...prev.kpis_incluidos, id],
    }));
  };

  const toggleProceso = (proceso: string) => {
    setFormInforme((prev: any) => ({
      ...prev,
      procesos_incluidos: prev.procesos_incluidos.includes(proceso)
        ? prev.procesos_incluidos.filter((p: string) => p !== proceso)
        : [...prev.procesos_incluidos, proceso],
    }));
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
            <FileText className="h-8 w-8 text-blue-600" />
            {t('auditor.reports.title', 'Informes de Auditoría')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('auditor.reports.subtitle', 'Genera y gestiona informes de auditoría estandarizados')}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={abrirModalGenerar}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
          >
            <Plus className="h-5 w-5" />
            {t('auditor.reports.generate', 'Generar Informe')}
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

      {/* Estadísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-sm text-gray-500">{t('auditor.reports.total', 'Total')}</p>
          <p className="text-2xl font-bold text-gray-900">{informes.length}</p>
        </div>
        <div className="bg-blue-50 rounded-lg shadow p-4 text-center border border-blue-200">
          <p className="text-sm text-blue-600">{t('auditor.reports.generated', 'Generados')}</p>
          <p className="text-2xl font-bold text-blue-600">
            {informes.filter((i) => i.estado === 'generado').length}
          </p>
        </div>
        <div className="bg-green-50 rounded-lg shadow p-4 text-center border border-green-200">
          <p className="text-sm text-green-600">{t('auditor.reports.signed', 'Firmados')}</p>
          <p className="text-2xl font-bold text-green-600">
            {informes.filter((i) => i.firmado_digitalmente).length}
          </p>
        </div>
        <div className="bg-purple-50 rounded-lg shadow p-4 text-center border border-purple-200">
          <p className="text-sm text-purple-600">{t('auditor.reports.thisMonth', 'Este Mes')}</p>
          <p className="text-2xl font-bold text-purple-600">
            {
              informes.filter((i) => {
                const fecha = new Date(i.generado_el);
                const hoy = new Date();
                return fecha.getMonth() === hoy.getMonth() && fecha.getFullYear() === hoy.getFullYear();
              }).length
            }
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap items-center gap-4">
          <Filter className="h-5 w-5 text-gray-500" />
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('auditor.reports.allTypes', 'Todos los tipos')}</option>
            {tipos.map((tipo) => (
              <option key={tipo.value} value={tipo.value}>
                {tipo.label}
              </option>
            ))}
          </select>
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('auditor.reports.allStatuses', 'Todos los estados')}</option>
            <option value="borrador">{t('auditor.reports.draft', 'Borrador')}</option>
            <option value="generado">{t('auditor.reports.generated', 'Generado')}</option>
            <option value="firmado">{t('auditor.reports.signed', 'Firmado')}</option>
            <option value="archivado">{t('auditor.reports.archived', 'Archivado')}</option>
          </select>
        </div>
      </div>

      {/* Lista de Informes */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('auditor.reports.report', 'Informe')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('auditor.reports.type', 'Tipo')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('auditor.reports.period', 'Período')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('auditor.reports.status', 'Estado')}
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('auditor.reports.generatedBy', 'Generado')}
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                {t('common.actions', 'Acciones')}
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {informes.map((informe) => (
              <tr key={informe.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div>
                    <p className="font-mono text-sm text-gray-500">{informe.numero_informe}</p>
                    <p className="font-medium text-gray-900">{informe.titulo}</p>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">{informe.tipo_display}</td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {formatFecha(informe.periodo_inicio)} - {formatFecha(informe.periodo_fin)}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${estadoColors[informe.estado]}`}>
                      {estadoIcons[informe.estado]}
                      {informe.estado_display}
                    </span>
                    {informe.firmado_digitalmente && (
                      <span title="Firmado digitalmente">
                        <BadgeCheck className="h-5 w-5 text-green-600" />
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm">
                    <p className="text-gray-900">{informe.generado_por_nombre}</p>
                    <p className="text-gray-500 flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {formatFecha(informe.generado_el)}
                    </p>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => verDetalle(informe)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title={t('common.view', 'Ver')}
                    >
                      <Eye className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => descargarPdf(informe)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition"
                      title={t('auditor.reports.download', 'Descargar')}
                    >
                      <FileDown className="h-5 w-5" />
                    </button>
                    {!informe.firmado_digitalmente && informe.estado === 'generado' && (
                      <button
                        onClick={() => abrirModalFirmar(informe)}
                        className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition"
                        title={t('auditor.reports.sign', 'Firmar')}
                      >
                        <BadgeCheck className="h-5 w-5" />
                      </button>
                    )}
                    {!informe.firmado_digitalmente && (
                      <button
                        onClick={() => eliminarInforme(informe.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        title={t('common.delete', 'Eliminar')}
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {informes.length === 0 && (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto" />
            <p className="mt-4 text-gray-500">
              {t('auditor.reports.noReports', 'No hay informes que mostrar')}
            </p>
          </div>
        )}
      </div>

      {/* Modal Generar Informe */}
      {mostrarModalGenerar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Plus className="h-6 w-6 text-green-600" />
                {t('auditor.reports.generateReport', 'Generar Nuevo Informe')}
              </h2>

              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      {t('auditor.reports.type', 'Tipo de Informe')}
                    </label>
                    <select
                      value={formInforme.tipo}
                      onChange={(e) => setFormInforme({ ...formInforme, tipo: e.target.value })}
                      className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {tipos.map((tipo) => (
                        <option key={tipo.value} value={tipo.value}>
                          {tipo.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      {t('auditor.reports.title', 'Título')}
                    </label>
                    <input
                      type="text"
                      value={formInforme.titulo}
                      onChange={(e) => setFormInforme({ ...formInforme, titulo: e.target.value })}
                      className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      {t('auditor.reports.periodStart', 'Período Inicio')}
                    </label>
                    <input
                      type="date"
                      value={formInforme.fecha_inicio}
                      onChange={(e) => setFormInforme({ ...formInforme, fecha_inicio: e.target.value })}
                      className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      {t('auditor.reports.periodEnd', 'Período Fin')}
                    </label>
                    <input
                      type="date"
                      value={formInforme.fecha_fin}
                      onChange={(e) => setFormInforme({ ...formInforme, fecha_fin: e.target.value })}
                      className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t('auditor.reports.executiveSummary', 'Resumen Ejecutivo')}
                  </label>
                  <textarea
                    value={formInforme.resumen_ejecutivo}
                    onChange={(e) => setFormInforme({ ...formInforme, resumen_ejecutivo: e.target.value })}
                    rows={3}
                    className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('auditor.reports.includeKpis', 'Incluir KPIs')}
                  </label>
                  <div className="max-h-32 overflow-auto border rounded-lg p-2">
                    {kpis.map((kpi) => (
                      <label key={kpi.id} className="flex items-center gap-2 p-1 hover:bg-gray-50 rounded">
                        <input
                          type="checkbox"
                          checked={formInforme.kpis_incluidos.includes(kpi.id)}
                          onChange={() => toggleKpi(kpi.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm">{kpi.codigo} - {kpi.nombre}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {t('auditor.reports.includeProcesses', 'Incluir Procesos')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {['permisos', 'vacaciones', 'fichajes', 'horas_extra'].map((proc) => (
                      <label key={proc} className="inline-flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formInforme.procesos_incluidos.includes(proc)}
                          onChange={() => toggleProceso(proc)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm capitalize">{proc}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t('auditor.reports.conclusions', 'Conclusiones')}
                  </label>
                  <textarea
                    value={formInforme.conclusiones}
                    onChange={(e) => setFormInforme({ ...formInforme, conclusiones: e.target.value })}
                    rows={3}
                    className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setMostrarModalGenerar(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  {t('common.cancel', 'Cancelar')}
                </button>
                <button
                  onClick={generarInforme}
                  disabled={procesando || !formInforme.titulo || !formInforme.fecha_inicio || !formInforme.fecha_fin}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                >
                  {procesando ? t('common.generating', 'Generando...') : t('auditor.reports.generate', 'Generar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Firmar Informe */}
      {mostrarModalFirmar && informeSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <BadgeCheck className="h-6 w-6 text-purple-600" />
                {t('auditor.reports.signReport', 'Firmar Informe Digitalmente')}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{informeSeleccionado.numero_informe}</p>

              <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-sm text-yellow-800">
                  {t(
                    'auditor.reports.signWarning',
                    'La firma digital es irreversible. Una vez firmado, el informe no podrá ser modificado ni eliminado.'
                  )}
                </p>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700">
                  {t('auditor.reports.confirmPassword', 'Confirme su contraseña')}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="••••••••"
                />
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setMostrarModalFirmar(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  {t('common.cancel', 'Cancelar')}
                </button>
                <button
                  onClick={firmarInforme}
                  disabled={procesando || !password}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50"
                >
                  {procesando ? t('common.signing', 'Firmando...') : t('auditor.reports.sign', 'Firmar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detalle Informe */}
      {mostrarModalDetalle && informeSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-auto">
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{informeSeleccionado.titulo}</h2>
                  <p className="text-sm font-mono text-gray-500">{informeSeleccionado.numero_informe}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${estadoColors[informeSeleccionado.estado]}`}>
                  {informeSeleccionado.estado_display}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">{t('auditor.reports.type', 'Tipo')}</p>
                  <p className="font-medium">{informeSeleccionado.tipo_display}</p>
                </div>
                <div>
                  <p className="text-gray-500">{t('auditor.reports.period', 'Período')}</p>
                  <p className="font-medium">
                    {formatFecha(informeSeleccionado.periodo_inicio)} - {formatFecha(informeSeleccionado.periodo_fin)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">{t('auditor.reports.generatedBy', 'Generado por')}</p>
                  <p className="font-medium">{informeSeleccionado.generado_por_nombre}</p>
                </div>
                <div>
                  <p className="text-gray-500">{t('auditor.reports.generatedAt', 'Fecha de generación')}</p>
                  <p className="font-medium">{formatFecha(informeSeleccionado.generado_el)}</p>
                </div>
              </div>

              {informeSeleccionado.resumen_ejecutivo && (
                <div className="mt-6">
                  <h3 className="font-semibold text-gray-900">{t('auditor.reports.executiveSummary', 'Resumen Ejecutivo')}</h3>
                  <p className="mt-2 text-gray-600">{informeSeleccionado.resumen_ejecutivo}</p>
                </div>
              )}

              {informeSeleccionado.hallazgos?.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold text-gray-900">{t('auditor.reports.findings', 'Hallazgos')}</h3>
                  <ul className="mt-2 space-y-2">
                    {informeSeleccionado.hallazgos.map((h: any, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <span className={`px-2 py-0.5 rounded text-xs uppercase ${
                          h.severidad === 'alta' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {h.severidad}
                        </span>
                        <span className="text-gray-600">{h.descripcion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {informeSeleccionado.recomendaciones?.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold text-gray-900">{t('auditor.reports.recommendations', 'Recomendaciones')}</h3>
                  <ul className="mt-2 space-y-2">
                    {informeSeleccionado.recomendaciones.map((r: any, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <span className={`px-2 py-0.5 rounded text-xs uppercase ${
                          r.prioridad === 'alta' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {r.prioridad}
                        </span>
                        <span className="text-gray-600">{r.descripcion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {informeSeleccionado.conclusiones && (
                <div className="mt-6">
                  <h3 className="font-semibold text-gray-900">{t('auditor.reports.conclusions', 'Conclusiones')}</h3>
                  <p className="mt-2 text-gray-600">{informeSeleccionado.conclusiones}</p>
                </div>
              )}

              {informeSeleccionado.firmado_digitalmente && (
                <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center gap-2">
                    <BadgeCheck className="h-6 w-6 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800">
                        {t('auditor.reports.digitallySigned', 'Firmado Digitalmente')}
                      </p>
                      <p className="text-sm text-green-600">
                        {informeSeleccionado.firmado_por_nombre} - {formatFecha(informeSeleccionado.firmado_el)}
                      </p>
                      <p className="text-xs text-green-500 font-mono mt-1">
                        Hash: {informeSeleccionado.firma_hash?.substring(0, 32)}...
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => descargarPdf(informeSeleccionado)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                >
                  <FileDown className="h-5 w-5" />
                  {t('auditor.reports.download', 'Descargar')}
                </button>
                <button
                  onClick={() => setMostrarModalDetalle(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  {t('common.close', 'Cerrar')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
