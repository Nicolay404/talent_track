import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, Download, Filter, Search, Calendar, User, Activity,
  RefreshCw, AlertTriangle, Shield, LogIn, Clock, Eye
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';
import { useTranslation } from 'react-i18next';

interface AuditLog {
  id: string;
  fecha: string;
  usuario_id: string;
  accion: string;
  entidad: string;
  entidad_id: string;
  detalles: any;
  ip: string;
}

interface EstadisticasAuditoria {
  total_registros: number;
  usuarios_activos: number;
  entidades: number;
  actividad_por_modulo: { modulo: string; actividad: number }[];
  eventos_recientes: any[];
  alertas_criticas_data: any[];
}

interface IntentosLogin {
  total_intentos: number;
  exitosos: number;
  fallidos: number;
  tasa_fallo: number;
  ips_sospechosas: { ip: string; count: number }[];
  ultimos_intentos: {
    email: string;
    exitoso: boolean;
    ip: string;
    fecha: string;
    razon_fallo: string | null;
  }[];
}

const LogsPage: React.FC = () => {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [estadisticas, setEstadisticas] = useState<EstadisticasAuditoria>({
    total_registros: 0,
    usuarios_activos: 0,
    entidades: 0,
    actividad_por_modulo: [],
    eventos_recientes: [],
    alertas_criticas_data: []
  });
  const [intentosLogin, setIntentosLogin] = useState<IntentosLogin>({
    total_intentos: 0,
    exitosos: 0,
    fallidos: 0,
    tasa_fallo: 0,
    ips_sospechosas: [],
    ultimos_intentos: []
  });
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEntidad, setFiltroEntidad] = useState<string>('todos');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [diasResumen, setDiasResumen] = useState(7);
  const [activeTab, setActiveTab] = useState<'logs' | 'resumen' | 'seguridad'>('logs');
  const [logSeleccionado, setLogSeleccionado] = useState<AuditLog | null>(null);

  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      const params = {
        search: busqueda || undefined,
        fecha_inicio: fechaInicio || undefined,
        fecha_fin: fechaFin || undefined,
        entidad: filtroEntidad !== 'todos' ? filtroEntidad : undefined,
      };

      const [logsData, resumenData, intentosData] = await Promise.all([
        serviciosExtendidos.auditoria.listarLogs(params),
        serviciosExtendidos.auditoria.obtenerResumen({ ...params, dias: diasResumen }),
        serviciosExtendidos.auditoria.obtenerIntentosLogin(diasResumen),
      ]);
      setLogs(logsData || []);
      setEstadisticas(resumenData || {
        total_registros: 0,
        usuarios_activos: 0,
        entidades: 0,
        actividad_por_modulo: [],
        eventos_recientes: [],
        alertas_criticas_data: []
      });
      setIntentosLogin(intentosData || {
        total_intentos: 0,
        exitosos: 0,
        fallidos: 0,
        tasa_fallo: 0,
        ips_sospechosas: [],
        ultimos_intentos: []
      });
    } catch (error) {
      // Manejo silencioso de errores según estándares de fiabilidad
    } finally {
      setCargando(false);
    }
  }, [busqueda, fechaInicio, fechaFin, filtroEntidad, diasResumen]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const buscarLogs = async () => {
    // Al filtrar, recargamos todo con los nuevos parámetros
    await cargarDatos();
  };

  const exportarLogs = async () => {
    try {
      const data = await serviciosExtendidos.reportes.exportarLogs(diasResumen);

      const headers = ['Fecha', 'Usuario', 'Acción', 'Entidad', 'ID Entidad', 'IP', 'Detalles'];
      const rows = data.logs.map((log: any) => [
        log.fecha,
        log.usuario_id || 'Sistema',
        log.accion,
        log.entidad,
        log.entidad_id,
        log.ip,
        JSON.stringify(log.detalles)
      ]);

      const csv = [headers.join(','), ...rows.map((r: string[]) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `logs-auditoria-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    } catch (error) {
      console.error('Error exportando logs:', error);
      alert('Error al exportar los logs');
    }
  };

  const logsFiltrados = logs; // Ya vienen filtrados desde el servidor

  const OPCIONES_ENTIDAD = [
    { label: t('auditorLogs.filters.entities.users'), value: 'User' },
    { label: t('auditorLogs.filters.entities.companies'), value: 'Empresa' },
    { label: t('auditorLogs.filters.entities.configs'), value: 'ConfiguracionSistema' },
    { label: t('auditorLogs.filters.entities.attendance'), value: 'EventoAsistencia' },
    { label: t('auditorLogs.filters.entities.hr'), value: 'Documento' },
  ];

  if (cargando && logs.length === 0) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">{t('auditorLogs.loading.logs')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('auditorLogs.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {t('auditorLogs.subtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={cargarDatos}>
            <RefreshCw size={18} className="mr-2" />
            {t('auditorLogs.actions.refresh')}
          </Button>
          <Button onClick={exportarLogs}>
            <Download size={18} className="mr-2" />
            {t('auditorLogs.actions.export')}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4">
          {[
            { id: 'logs', label: t('auditorLogs.tabs.logs'), icon: FileText },
            { id: 'resumen', label: t('auditorLogs.tabs.summary'), icon: Activity },
            { id: 'seguridad', label: t('auditorLogs.tabs.security'), icon: Shield },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-3 px-4 font-medium text-sm border-b-2 transition-colors ${activeTab === tab.id
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab: Registros de Actividad */}
      {activeTab === 'logs' && (
        <>
          {/* Estadísticas Rápidas */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm mb-1">{t('auditorLogs.stats.totalRecords')}</p>
                  <h3 className="text-3xl font-bold">{estadisticas.total_registros || logs.length}</h3>
                </div>
                <div className="p-3 bg-white/20 rounded-lg">
                  <FileText size={24} />
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm mb-1">{t('auditorLogs.stats.activeUsers')}</p>
                  <h3 className="text-3xl font-bold">{estadisticas.usuarios_activos || 0}</h3>
                </div>
                <div className="p-3 bg-white/20 rounded-lg">
                  <User size={24} />
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm mb-1">{t('auditorLogs.stats.entities')}</p>
                  <h3 className="text-3xl font-bold">{estadisticas.entidades || 0}</h3>
                </div>
                <div className="p-3 bg-white/20 rounded-lg">
                  <Activity size={24} />
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm mb-1">{t('auditorLogs.stats.period')}</p>
                  <h3 className="text-3xl font-bold">{diasResumen} {t('auditorLogs.stats.days')}</h3>
                </div>
                <div className="p-3 bg-white/20 rounded-lg">
                  <Calendar size={24} />
                </div>
              </div>
            </Card>
          </div>

          {/* Filtros */}
          <Card>
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('auditorLogs.filters.search')}
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder={t('auditorLogs.filters.placeholder')}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('auditorLogs.filters.entity')}
                </label>
                <select
                  value={filtroEntidad}
                  onChange={(e) => setFiltroEntidad(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="todos">{t('auditorLogs.filters.all')}</option>
                  {OPCIONES_ENTIDAD.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('auditorLogs.filters.startDate')}
                </label>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('auditorLogs.filters.endDate')}
                </label>
                <input
                  type="date"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <Button onClick={buscarLogs}>
                <Filter size={18} className="mr-2" />
                {t('auditorLogs.actions.filter')}
              </Button>
            </div>
          </Card>

          {/* Tabla de Logs */}
          <Card title={`${t('auditorLogs.tabs.logs')} (${logsFiltrados.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorLogs.table.date')}</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorLogs.table.user')}</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorLogs.table.action')}</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorLogs.table.entity')}</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorLogs.table.ip')}</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorLogs.table.details')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {logsFiltrados.slice(0, 100).map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                      <td className="px-4 py-3 text-sm">
                        {new Date(log.fecha).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {log.usuario_id?.slice(0, 8) || 'Sistema'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-brand-100 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400 rounded text-xs">
                          {log.accion}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">{log.entidad}</td>
                      <td className="px-4 py-3 font-mono text-xs">{log.ip || 'N/A'}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setLogSeleccionado(log)}
                          className="text-brand-600 hover:text-brand-800"
                        >
                          <Eye size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {logsFiltrados.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  {t('auditorLogs.table.empty')}
                </div>
              )}
            </div>
          </Card>
        </>
      )}

      {/* Tab: Resumen */}
      {activeTab === 'resumen' && (
        <div className="space-y-6">
          {cargando ? (
            <p className="text-center py-10 text-slate-500">{t('auditorLogs.loading.stats')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card title={t('auditorLogs.summary.moduleActivity')}>
                <div className="space-y-3">
                  {estadisticas?.actividad_por_modulo?.length > 0 ? (
                    estadisticas.actividad_por_modulo.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <span className="font-medium">{item.modulo}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-24 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-brand-600 h-full"
                              style={{ width: `${Math.min((item.actividad / (estadisticas.total_registros || 1)) * 100, 100)}%` }}
                            />
                          </div>
                          <span className="px-3 py-1 bg-brand-100 text-brand-700 rounded-full text-sm">
                            {item.actividad}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 text-center py-4">{t('auditorLogs.summary.noActivity')}</p>
                  )}
                </div>
              </Card>

              <Card title={t('auditorLogs.summary.criticalAlerts')}>
                <div className="space-y-3">
                  {estadisticas?.alertas_criticas_data?.length > 0 ? (
                    estadisticas.alertas_criticas_data.map((alerta, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-800">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="text-red-500" size={18} />
                          <div>
                            <p className="font-semibold text-red-700 dark:text-red-400">{alerta.tipo}</p>
                            <p className="text-xs text-red-600/70 dark:text-red-400/70">{alerta.usuario} • {alerta.tiempo}</p>
                          </div>
                        </div>
                        <span className="px-2 py-1 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded text-xs font-bold uppercase">
                          {alerta.severidad}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6">
                      <Shield className="mx-auto text-green-500 mb-2" size={32} />
                      <p className="text-slate-500">{t('auditorLogs.summary.noAlerts')}</p>
                    </div>
                  )}
                </div>
              </Card>

              <Card title={t('auditorLogs.summary.recentEvents')} className="md:col-span-2">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="text-xs text-slate-500 border-b">
                      <tr>
                        <th className="text-left py-2">{t('auditorLogs.summary.event')}</th>
                        <th className="text-left py-2">{t('auditorLogs.summary.user')}</th>
                        <th className="text-left py-2">{t('auditorLogs.summary.detail')}</th>
                        <th className="text-right py-2">{t('auditorLogs.summary.time')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {estadisticas?.eventos_recientes?.length > 0 ? (
                        estadisticas.eventos_recientes.map((evento, idx) => (
                          <tr key={idx} className="text-sm">
                            <td className="py-2">
                              <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs">
                                {evento.accion}
                              </span>
                            </td>
                            <td className="py-2 text-xs font-mono">{evento.usuario}</td>
                            <td className="py-2 text-slate-600 dark:text-slate-400 truncate max-w-xs">{evento.detalle}</td>
                            <td className="py-2 text-right text-slate-500">{evento.tiempo}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="text-center py-4 text-slate-500">{t('auditorLogs.summary.noEvents')}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Tab: Seguridad */}
      {activeTab === 'seguridad' && (
        <div className="space-y-6">
          {cargando ? (
            <p className="text-center py-10 text-slate-500">{t('auditorLogs.loading.security')}</p>
          ) : (
            <>
              {/* Estadísticas de Login */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm mb-1">{t('auditorLogs.security.totalAttempts')}</p>
                      <h3 className="text-3xl font-bold">{intentosLogin?.total_intentos || 0}</h3>
                    </div>
                    <LogIn size={32} className="text-white/50" />
                  </div>
                </Card>

                <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm mb-1">{t('auditorLogs.security.success')}</p>
                      <h3 className="text-3xl font-bold">{intentosLogin?.exitosos || 0}</h3>
                    </div>
                    <Shield size={32} className="text-white/50" />
                  </div>
                </Card>

                <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white border-none">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-red-100 text-sm mb-1">{t('auditorLogs.security.failed')}</p>
                      <h3 className="text-3xl font-bold">{intentosLogin?.fallidos || 0}</h3>
                    </div>
                    <AlertTriangle size={32} className="text-white/50" />
                  </div>
                </Card>

                <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-orange-100 text-sm mb-1">{t('auditorLogs.security.failureRate')}</p>
                      <h3 className="text-3xl font-bold">{intentosLogin?.tasa_fallo || 0}%</h3>
                    </div>
                    <Clock size={32} className="text-white/50" />
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* IPs Sospechosas */}
                <Card title={t('auditorLogs.security.topFailedIps')}>
                  <div className="space-y-3">
                    {intentosLogin?.ips_sospechosas?.length > 0 ? (
                      intentosLogin.ips_sospechosas.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          <span className="font-mono text-sm">{item.ip}</span>
                          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-bold">
                            {item.count} {t('auditorLogs.security.failures')}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-green-600">
                        <Shield size={48} className="mx-auto mb-2 opacity-50" />
                        <p>{t('auditorLogs.security.noSuspiciousIps')}</p>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Últimos Intentos */}
                <Card title={t('auditorLogs.security.lastLoginAttempts')}>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {intentosLogin?.ultimos_intentos?.length > 0 ? (
                      intentosLogin.ultimos_intentos.slice(0, 20).map((intento, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-between p-2 rounded-lg ${intento.exitoso
                              ? 'bg-green-50 dark:bg-green-900/20'
                              : 'bg-red-50 dark:bg-red-900/20'
                            }`}
                        >
                          <div>
                            <p className="text-sm font-medium">{intento.email}</p>
                            <p className="text-xs text-slate-500">
                              {intento.ip} • {intento.fecha ? new Date(intento.fecha).toLocaleString() : 'N/A'}
                            </p>
                          </div>
                          <span className={`px-2 py-1 rounded text-xs ${intento.exitoso
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                            }`}>
                            {intento.exitoso ? 'OK' : intento.razon_fallo || 'Fallido'}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-center py-4 text-slate-500">{t('auditorLogs.security.noAttempts')}</p>
                    )}
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {/* Modal Detalles del Log */}
      <Modal
        isOpen={!!logSeleccionado}
        onClose={() => setLogSeleccionado(null)}
        title={t('auditorLogs.modal.title')}
      >
        {logSeleccionado && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500">{t('auditorLogs.modal.id')}</p>
                <p className="font-mono text-sm">{logSeleccionado.id}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('auditorLogs.modal.date')}</p>
                <p className="font-medium">{new Date(logSeleccionado.fecha).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('auditorLogs.modal.userId')}</p>
                <p className="font-mono text-sm">{logSeleccionado.usuario_id || 'Sistema'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('auditorLogs.modal.ip')}</p>
                <p className="font-mono text-sm">{logSeleccionado.ip || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('auditorLogs.modal.action')}</p>
                <span className="px-2 py-1 bg-brand-100 text-brand-700 rounded text-sm">
                  {logSeleccionado.accion}
                </span>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t('auditorLogs.modal.entity')}</p>
                <p className="font-medium">{logSeleccionado.entidad}</p>
              </div>
            </div>

            {logSeleccionado.entidad_id && (
              <div>
                <p className="text-sm text-slate-500">{t('auditorLogs.modal.entityId')}</p>
                <p className="font-mono text-sm">{logSeleccionado.entidad_id}</p>
              </div>
            )}

            {logSeleccionado.detalles && (
              <div>
                <p className="text-sm text-slate-500 mb-2">{t('auditorLogs.modal.details')}</p>
                <pre className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg text-sm overflow-x-auto">
                  {JSON.stringify(logSeleccionado.detalles, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LogsPage;
