import React, { useState, useEffect } from 'react';
import { 
  FileText, Download, Filter, Search, Calendar, User, Activity, 
  RefreshCw, AlertTriangle, Shield, LogIn, Clock, Eye
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';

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

interface Resumen {
  total_registros: number;
  acciones_mas_frecuentes: { accion: string; count: number }[];
  entidades_mas_afectadas: { entidad: string; count: number }[];
  usuarios_mas_activos: { usuario_id: string; count: number }[];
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
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [intentosLogin, setIntentosLogin] = useState<IntentosLogin | null>(null);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEntidad, setFiltroEntidad] = useState<string>('todos');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [diasResumen, setDiasResumen] = useState(7);
  const [activeTab, setActiveTab] = useState<'logs' | 'resumen' | 'seguridad'>('logs');
  const [logSeleccionado, setLogSeleccionado] = useState<AuditLog | null>(null);

  useEffect(() => {
    cargarDatos();
  }, [diasResumen]);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [logsData, resumenData, intentosData] = await Promise.all([
        serviciosExtendidos.auditoria.listarLogs({
          fecha_inicio: fechaInicio || undefined,
          fecha_fin: fechaFin || undefined,
          entidad: filtroEntidad !== 'todos' ? filtroEntidad : undefined,
        }),
        serviciosExtendidos.auditoria.obtenerResumen(diasResumen),
        serviciosExtendidos.auditoria.obtenerIntentosLogin(diasResumen),
      ]);
      setLogs(logsData);
      setResumen(resumenData);
      setIntentosLogin(intentosData);
    } catch (error) {
      console.error('Error cargando datos de auditoría:', error);
    } finally {
      setCargando(false);
    }
  };

  const buscarLogs = async () => {
    try {
      setCargando(true);
      const logsData = await serviciosExtendidos.auditoria.listarLogs({
        fecha_inicio: fechaInicio || undefined,
        fecha_fin: fechaFin || undefined,
        entidad: filtroEntidad !== 'todos' ? filtroEntidad : undefined,
      });
      setLogs(logsData);
    } catch (error) {
      console.error('Error buscando logs:', error);
    } finally {
      setCargando(false);
    }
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

  const logsFiltrados = logs.filter(log => {
    if (!busqueda) return true;
    const searchLower = busqueda.toLowerCase();
    return (
      log.accion?.toLowerCase().includes(searchLower) ||
      log.entidad?.toLowerCase().includes(searchLower) ||
      log.usuario_id?.toLowerCase().includes(searchLower) ||
      log.ip?.toLowerCase().includes(searchLower)
    );
  });

  const entidadesUnicas = [...new Set(logs.map(l => l.entidad).filter(Boolean))];

  if (cargando && logs.length === 0) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando registros de auditoría...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Auditoría del Sistema</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Registro completo de todas las actividades y trazabilidad
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={cargarDatos}>
            <RefreshCw size={18} className="mr-2" />
            Actualizar
          </Button>
          <Button onClick={exportarLogs}>
            <Download size={18} className="mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4">
          {[
            { id: 'logs', label: 'Registros de Actividad', icon: FileText },
            { id: 'resumen', label: 'Resumen', icon: Activity },
            { id: 'seguridad', label: 'Seguridad', icon: Shield },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-3 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab.id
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
                  <p className="text-blue-100 text-sm mb-1">Total Registros</p>
                  <h3 className="text-3xl font-bold">{resumen?.total_registros || logs.length}</h3>
                </div>
                <div className="p-3 bg-white/20 rounded-lg">
                  <FileText size={24} />
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm mb-1">Usuarios Activos</p>
                  <h3 className="text-3xl font-bold">{resumen?.usuarios_mas_activos?.length || 0}</h3>
                </div>
                <div className="p-3 bg-white/20 rounded-lg">
                  <User size={24} />
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm mb-1">Entidades</p>
                  <h3 className="text-3xl font-bold">{resumen?.entidades_mas_afectadas?.length || 0}</h3>
                </div>
                <div className="p-3 bg-white/20 rounded-lg">
                  <Activity size={24} />
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm mb-1">Período</p>
                  <h3 className="text-3xl font-bold">{diasResumen} días</h3>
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
                  Buscar
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Buscar en logs..."
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Entidad
                </label>
                <select
                  value={filtroEntidad}
                  onChange={(e) => setFiltroEntidad(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="todos">Todas</option>
                  {entidadesUnicas.map(e => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Fecha Inicio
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
                  Fecha Fin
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
                Filtrar
              </Button>
            </div>
          </Card>

          {/* Tabla de Logs */}
          <Card title={`Registros (${logsFiltrados.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Usuario</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Acción</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Entidad</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">IP</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">Detalles</th>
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
                  No se encontraron registros
                </div>
              )}
            </div>
          </Card>
        </>
      )}

      {/* Tab: Resumen */}
      {activeTab === 'resumen' && resumen && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Acciones Más Frecuentes">
            <div className="space-y-3">
              {resumen.acciones_mas_frecuentes.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="font-medium">{item.accion}</span>
                  <span className="px-3 py-1 bg-brand-100 text-brand-700 rounded-full text-sm">
                    {item.count}
                  </span>
                </div>
              ))}
              {resumen.acciones_mas_frecuentes.length === 0 && (
                <p className="text-slate-500 text-center py-4">Sin datos</p>
              )}
            </div>
          </Card>

          <Card title="Entidades Más Afectadas">
            <div className="space-y-3">
              {resumen.entidades_mas_afectadas.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="font-medium">{item.entidad}</span>
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                    {item.count}
                  </span>
                </div>
              ))}
              {resumen.entidades_mas_afectadas.length === 0 && (
                <p className="text-slate-500 text-center py-4">Sin datos</p>
              )}
            </div>
          </Card>

          <Card title="Usuarios Más Activos" className="md:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {resumen.usuarios_mas_activos.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="font-mono text-sm">{item.usuario_id?.slice(0, 8) || 'N/A'}</span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                    {item.count} acciones
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Seguridad */}
      {activeTab === 'seguridad' && intentosLogin && (
        <div className="space-y-6">
          {/* Estadísticas de Login */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm mb-1">Total Intentos</p>
                  <h3 className="text-3xl font-bold">{intentosLogin.total_intentos}</h3>
                </div>
                <LogIn size={32} className="text-white/50" />
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm mb-1">Exitosos</p>
                  <h3 className="text-3xl font-bold">{intentosLogin.exitosos}</h3>
                </div>
                <Shield size={32} className="text-white/50" />
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-100 text-sm mb-1">Fallidos</p>
                  <h3 className="text-3xl font-bold">{intentosLogin.fallidos}</h3>
                </div>
                <AlertTriangle size={32} className="text-white/50" />
              </div>
            </Card>

            <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm mb-1">Tasa de Fallo</p>
                  <h3 className="text-3xl font-bold">{intentosLogin.tasa_fallo}%</h3>
                </div>
                <Clock size={32} className="text-white/50" />
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* IPs Sospechosas */}
            <Card title="IPs con Más Intentos Fallidos">
              <div className="space-y-3">
                {intentosLogin.ips_sospechosas.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <span className="font-mono text-sm">{item.ip}</span>
                    <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-bold">
                      {item.count} fallos
                    </span>
                  </div>
                ))}
                {intentosLogin.ips_sospechosas.length === 0 && (
                  <div className="text-center py-8 text-green-600">
                    <Shield size={48} className="mx-auto mb-2 opacity-50" />
                    <p>No hay IPs sospechosas</p>
                  </div>
                )}
              </div>
            </Card>

            {/* Últimos Intentos */}
            <Card title="Últimos Intentos de Login">
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {intentosLogin.ultimos_intentos.slice(0, 20).map((intento, idx) => (
                  <div 
                    key={idx} 
                    className={`flex items-center justify-between p-2 rounded-lg ${
                      intento.exitoso 
                        ? 'bg-green-50 dark:bg-green-900/20' 
                        : 'bg-red-50 dark:bg-red-900/20'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium">{intento.email}</p>
                      <p className="text-xs text-slate-500">
                        {intento.ip} • {new Date(intento.fecha).toLocaleString()}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      intento.exitoso 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {intento.exitoso ? 'OK' : intento.razon_fallo || 'Fallido'}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Modal Detalles del Log */}
      <Modal
        isOpen={!!logSeleccionado}
        onClose={() => setLogSeleccionado(null)}
        title="Detalles del Registro"
      >
        {logSeleccionado && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500">ID</p>
                <p className="font-mono text-sm">{logSeleccionado.id}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Fecha</p>
                <p className="font-medium">{new Date(logSeleccionado.fecha).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Usuario ID</p>
                <p className="font-mono text-sm">{logSeleccionado.usuario_id || 'Sistema'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">IP</p>
                <p className="font-mono text-sm">{logSeleccionado.ip || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">Acción</p>
                <span className="px-2 py-1 bg-brand-100 text-brand-700 rounded text-sm">
                  {logSeleccionado.accion}
                </span>
              </div>
              <div>
                <p className="text-sm text-slate-500">Entidad</p>
                <p className="font-medium">{logSeleccionado.entidad}</p>
              </div>
            </div>
            
            {logSeleccionado.entidad_id && (
              <div>
                <p className="text-sm text-slate-500">ID de Entidad</p>
                <p className="font-mono text-sm">{logSeleccionado.entidad_id}</p>
              </div>
            )}

            {logSeleccionado.detalles && (
              <div>
                <p className="text-sm text-slate-500 mb-2">Detalles</p>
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
