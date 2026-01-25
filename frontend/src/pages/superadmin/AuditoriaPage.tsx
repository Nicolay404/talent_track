import React, { useState, useEffect } from 'react';
import { Shield, Search, Filter, Eye, AlertTriangle, CheckCircle, Info, XCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { serviciosAPI } from '../../services/serviciosAPI';

const formatearFechaLocal = (fechaIso: string): string => {
  if (!fechaIso) return '-';
  const date = new Date(fechaIso);
  if (Number.isNaN(date.getTime())) return '-';

  const dia = date.getDate().toString().padStart(2, '0');
  const mes = (date.getMonth() + 1).toString().padStart(2, '0');
  const anio = date.getFullYear();

  let horas = date.getHours();
  const minutos = date.getMinutes().toString().padStart(2, '0');
  const sufijo = horas >= 12 ? 'PM' : 'AM';
  horas = horas % 12;
  if (horas === 0) horas = 12;
  const horasStr = horas.toString().padStart(2, '0');

  return `${dia}/${mes}/${anio} ${horasStr}:${minutos} ${sufijo}`;
};

const AuditoriaPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroAccion, setFiltroAccion] = useState('todas');
  const [filtroUsuario, setFiltroUsuario] = useState('todos');

  // Cargar logs al cambiar filtros
  useEffect(() => {
    cargarLogs();
  }, [busqueda, filtroAccion, filtroUsuario]);

  const cargarLogs = async () => {
    setCargando(true);
    try {
      const params: any = {};
      if (busqueda) params.search = busqueda;
      if (filtroAccion !== 'todas') params.accion = filtroAccion;
      if (filtroUsuario !== 'todos') params.usuario_id = filtroUsuario;

      const data = await serviciosAPI.auditoria.obtenerLogs(params);
      setLogs(data);
    } catch (error) {
      console.error('Error al cargar logs:', error);
    } finally {
      setCargando(false);
    }
  };

  // Ya no filtramos en el cliente (lo hace el backend), 
  // pero mantengo la variable para no romper el resto del componente
  const logsFiltrados = logs;

  const getIconoPorAccion = (accion: string) => {
    const accionLower = accion?.toLowerCase() || '';
    if (accionLower.includes('crear') || accionLower.includes('create')) return <CheckCircle className="text-green-500" size={20} />;
    if (accionLower.includes('eliminar') || accionLower.includes('delete') || accionLower.includes('borrar')) return <XCircle className="text-red-500" size={20} />;
    if (accionLower.includes('error') || accionLower.includes('fallo')) return <AlertTriangle className="text-red-500" size={20} />;
    if (accionLower.includes('actualizar') || accionLower.includes('update') || accionLower.includes('editar')) return <Info className="text-blue-500" size={20} />;
    return <Eye className="text-slate-500" size={20} />;
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center gap-3">
        <Shield size={32} className="text-purple-600" />
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Auditoría Global del Sistema</h2>
          <p className="text-slate-500 dark:text-slate-400">Registro completo de todas las acciones del sistema</p>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: 'Total Registros', valor: logs.length, icono: Shield, color: 'from-blue-500 to-blue-600' },
          { titulo: 'Hoy', valor: logs.filter((l: any) => {
            const hoy = new Date().toDateString();
            return new Date(l.fecha).toDateString() === hoy;
          }).length, icono: CheckCircle, color: 'from-green-500 to-green-600' },
          { titulo: 'Alertas', valor: logs.filter((l: any) => l.accion?.includes('error') || l.accion?.includes('fallo')).length, icono: AlertTriangle, color: 'from-red-500 to-red-600' },
          { titulo: 'Usuarios Únicos', valor: new Set(logs.map((l: any) => l.usuario_id)).size, icono: Eye, color: 'from-purple-500 to-purple-600' },
        ].map((stat, index) => {
          const Icono = stat.icono;
          return (
            <Card key={index}>
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
                <Icono size={24} className="text-white" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stat.valor}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{stat.titulo}</p>
            </Card>
          );
        })}
      </div>

      {/* Filtros */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Buscar en logs..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <select
              value={filtroAccion}
              onChange={(e) => setFiltroAccion(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="todas">Todas las acciones</option>
              <option value="CREAR">Crear</option>
              <option value="EDITAR">Actualizar/Editar</option>
              <option value="ELIMINAR">Eliminar</option>
              <option value="LOGIN">Login</option>
              <option value="LOGIN_FALLIDO">Login Fallido</option>
              <option value="UPDATE_CONFIG">Cambio Config</option>
            </select>
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <select
              value={filtroUsuario}
              onChange={(e) => setFiltroUsuario(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="todos">Todos los usuarios</option>
              {/* Usamos un Map para tener IDs únicos y nombres asociados */}
              {Array.from(
                logs.reduce((map, l) => {
                  if (l.usuario_id) {
                    map.set(l.usuario_id, l.usuario_nombre || l.usuario_email || l.usuario_id);
                  }
                  return map;
                }, new Map()).entries()
              ).map(([id, nombre]: any) => (
                <option key={id} value={id}>{nombre}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Tabla de logs */}
      <Card title="Registro de Auditoría">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha/Hora</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Usuario</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Acción</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Detalle</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {logsFiltrados.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                      {formatearFechaLocal(log.fecha)}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                    <div className="flex flex-col">
                      <span>{log.usuario_nombre || 'Sistema'}</span>
                      {log.usuario_email && (
                        <span className="text-xs text-slate-500 font-normal">{log.usuario_email}</span>
                      )}
                      {!log.usuario_nombre && log.usuario_id && (
                        <span className="text-[10px] text-slate-400 font-mono truncate max-w-[150px]">{log.usuario_id}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {getIconoPorAccion(log.accion)}
                      <span className="text-sm text-slate-900 dark:text-white">{log.accion}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 max-w-md truncate">
                    {log.entidad ? `${log.entidad} ${log.entidad_id || ''}` : (log.detalles ? JSON.stringify(log.detalles) : 'Sin detalles')}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-500">
                    {log.ip || 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {logsFiltrados.length === 0 && (
        <div className="text-center py-12">
          <Shield size={48} className="mx-auto text-slate-300 dark:text-slate-700 mb-4" />
          <p className="text-slate-500 dark:text-slate-400">No se encontraron registros</p>
        </div>
      )}

      {/* Resumen por tipo de acción */}
      <Card title="Resumen por Tipo de Acción">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {['CREAR', 'EDITAR', 'ELIMINAR', 'LOGIN', 'UPDATE_CONFIG'].map((tipo) => {
            const cantidad = logs.filter((l: any) => l.accion === tipo).length;
            return (
              <div key={tipo} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 text-center">
                <p className="text-2xl font-bold text-brand-600">{cantidad}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{tipo}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default AuditoriaPage;
