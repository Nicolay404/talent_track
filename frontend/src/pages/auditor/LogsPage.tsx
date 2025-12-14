import React, { useState, useEffect } from 'react';
import { FileText, Download, Filter, Search, Calendar, User, Activity } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

interface AuditLog {
  id: number;
  fecha: string;
  hora: string;
  usuario: string;
  accion: string;
  modulo: string;
  detalles: string;
  ip: string;
  resultado: 'exitoso' | 'fallido';
}

const LogsPage: React.FC = () => {
  const [logs, establecerLogs] = useState<AuditLog[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroModulo, establecerFiltroModulo] = useState<string>('todos');
  const [filtroResultado, establecerFiltroResultado] = useState<string>('todos');
  const [fechaInicio, establecerFechaInicio] = useState('');
  const [fechaFin, establecerFechaFin] = useState('');

  useEffect(() => {
    cargarLogs();
  }, []);

  const cargarLogs = async () => {
    try {
      establecerCargando(true);
      // Simulación de datos - en producción vendría de serviciosAPI.logs.listarLogs()
      const datosMock: AuditLog[] = [
        {
          id: 1,
          fecha: new Date().toISOString().split('T')[0],
          hora: '10:30:45',
          usuario: 'admin@talenttrack.com',
          accion: 'Creación de empresa',
          modulo: 'Empresas',
          detalles: 'Nueva empresa "Tech Solutions S.A." creada',
          ip: '192.168.1.100',
          resultado: 'exitoso',
        },
        {
          id: 2,
          fecha: new Date().toISOString().split('T')[0],
          hora: '11:15:22',
          usuario: 'rrhh@empresa.com',
          accion: 'Modificación de empleado',
          modulo: 'Empleados',
          detalles: 'Actualizado datos de Juan Pérez - Salario modificado',
          ip: '192.168.1.101',
          resultado: 'exitoso',
        },
        {
          id: 3,
          fecha: new Date().toISOString().split('T')[0],
          hora: '12:45:10',
          usuario: 'usuario@test.com',
          accion: 'Intento de acceso no autorizado',
          modulo: 'Seguridad',
          detalles: 'Intento de acceso a módulo de configuración sin permisos',
          ip: '192.168.1.102',
          resultado: 'fallido',
        },
        {
          id: 4,
          fecha: new Date().toISOString().split('T')[0],
          hora: '14:20:33',
          usuario: 'rrhh@empresa.com',
          accion: 'Aprobación de solicitud',
          modulo: 'Solicitudes',
          detalles: 'Solicitud de vacaciones #125 aprobada para María González',
          ip: '192.168.1.101',
          resultado: 'exitoso',
        },
        {
          id: 5,
          fecha: new Date().toISOString().split('T')[0],
          hora: '15:50:17',
          usuario: 'manager@empresa.com',
          accion: 'Asignación de tarea',
          modulo: 'Tareas',
          detalles: 'Nueva tarea "Actualizar documentación" asignada a Carlos López',
          ip: '192.168.1.103',
          resultado: 'exitoso',
        },
      ];
      establecerLogs(datosMock);
    } catch (error) {
      console.error('Error al cargar logs:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const calcularEstadisticas = () => {
    const total = logs.length;
    const exitosos = logs.filter(l => l.resultado === 'exitoso').length;
    const fallidos = logs.filter(l => l.resultado === 'fallido').length;
    const modulosUnicos = new Set(logs.map(l => l.modulo)).size;

    return { total, exitosos, fallidos, modulosUnicos };
  };

  const estadisticas = calcularEstadisticas();

  const logsFiltrados = logs.filter(log => {
    const cumpleBusqueda = log.usuario.toLowerCase().includes(busqueda.toLowerCase()) ||
                          log.accion.toLowerCase().includes(busqueda.toLowerCase()) ||
                          log.detalles.toLowerCase().includes(busqueda.toLowerCase());
    const cumpleFiltroModulo = filtroModulo === 'todos' || log.modulo === filtroModulo;
    const cumpleFiltroResultado = filtroResultado === 'todos' || log.resultado === filtroResultado;
    const cumpleFechaInicio = !fechaInicio || log.fecha >= fechaInicio;
    const cumpleFechaFin = !fechaFin || log.fecha <= fechaFin;

    return cumpleBusqueda && cumpleFiltroModulo && cumpleFiltroResultado && cumpleFechaInicio && cumpleFechaFin;
  });

  const exportarLogs = () => {
    const csv = [
      ['Fecha', 'Hora', 'Usuario', 'Acción', 'Módulo', 'Detalles', 'IP', 'Resultado'].join(','),
      ...logsFiltrados.map(log =>
        [log.fecha, log.hora, log.usuario, log.accion, log.modulo, log.detalles, log.ip, log.resultado].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-auditoria-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Logs de Auditoría</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Registro de todas las acciones realizadas en el sistema
          </p>
        </div>
        <Button onClick={exportarLogs}>
          <Download size={18} className="mr-2" />
          Exportar
        </Button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total Logs</p>
              <h3 className="text-3xl font-bold">{estadisticas.total}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <FileText size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Exitosos</p>
              <h3 className="text-3xl font-bold">{estadisticas.exitosos}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Activity size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm mb-1">Fallidos</p>
              <h3 className="text-3xl font-bold">{estadisticas.fallidos}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Activity size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">Módulos</p>
              <h3 className="text-3xl font-bold">{estadisticas.modulosUnicos}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Filter size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Search size={14} className="inline mr-1" />
                Buscar
              </label>
              <Input
                placeholder="Usuario, acción o detalles..."
                value={busqueda}
                onChange={(e) => establecerBusqueda(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Filter size={14} className="inline mr-1" />
                Módulo
              </label>
              <select
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                value={filtroModulo}
                onChange={(e) => establecerFiltroModulo(e.target.value)}
              >
                <option value="todos">Todos los módulos</option>
                <option value="Empresas">Empresas</option>
                <option value="Empleados">Empleados</option>
                <option value="Solicitudes">Solicitudes</option>
                <option value="Tareas">Tareas</option>
                <option value="Seguridad">Seguridad</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Activity size={14} className="inline mr-1" />
                Resultado
              </label>
              <select
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                value={filtroResultado}
                onChange={(e) => establecerFiltroResultado(e.target.value)}
              >
                <option value="todos">Todos</option>
                <option value="exitoso">Exitoso</option>
                <option value="fallido">Fallido</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Calendar size={14} className="inline mr-1" />
                Fecha Inicio
              </label>
              <Input
                type="date"
                value={fechaInicio}
                onChange={(e) => establecerFechaInicio(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Calendar size={14} className="inline mr-1" />
                Fecha Fin
              </label>
              <Input
                type="date"
                value={fechaFin}
                onChange={(e) => establecerFechaFin(e.target.value)}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Tabla de Logs */}
      <Card title="Registros de Auditoría">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Fecha/Hora
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Usuario
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Acción
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Módulo
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Detalles
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  IP
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Resultado
                </th>
              </tr>
            </thead>
            <tbody>
              {logsFiltrados.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-white">
                    <div className="flex flex-col">
                      <span>{new Date(log.fecha).toLocaleDateString('es-EC')}</span>
                      <span className="text-xs text-slate-500">{log.hora}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-white">
                    <div className="flex items-center gap-2">
                      <User size={14} className="text-slate-400" />
                      {log.usuario}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-900 dark:text-white">
                    {log.accion}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                      {log.modulo}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600 dark:text-slate-300 max-w-xs truncate">
                    {log.detalles}
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-500 dark:text-slate-400 font-mono">
                    {log.ip}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        log.resultado === 'exitoso'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}
                    >
                      {log.resultado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {logsFiltrados.length === 0 && (
          <div className="text-center py-12">
            <FileText size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-400">No hay logs que coincidan con los filtros</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default LogsPage;
