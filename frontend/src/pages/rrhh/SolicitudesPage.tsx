import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  FileText,
  Download,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import solicitudesService from '../../services/solicitudes.service';
import { LeaveRequest } from '../../types';

const SolicitudesPage: React.FC = () => {
  const { t } = useTranslation();
  const [solicitudes, establecerSolicitudes] = useState<LeaveRequest[]>([]);
  const [solicitudesFiltradas, establecerSolicitudesFiltradas] = useState<LeaveRequest[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroEstado, establecerFiltroEstado] = useState<'todos' | 'pendiente' | 'aprobado' | 'rechazado'>(
    'todos'
  );
  const [cargando, establecerCargando] = useState(true);
  const [modalDetalle, establecerModalDetalle] = useState(false);
  const [solicitudSeleccionada, establecerSolicitudSeleccionada] = useState<LeaveRequest | null>(null);

  useEffect(() => {
    cargarSolicitudes();
  }, []);

  useEffect(() => {
    filtrarSolicitudes();
  }, [solicitudes, busqueda, filtroEstado]);

  const cargarSolicitudes = async () => {
    try {
      establecerCargando(true);
      const datos = await solicitudesService.getAll();
      establecerSolicitudes(datos);
    } catch (error) {
      console.error('Error al cargar solicitudes:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const filtrarSolicitudes = () => {
    let resultado = solicitudes;

    // Filtrar por búsqueda
    if (busqueda) {
      const terminoBusqueda = busqueda.toLowerCase();
      resultado = resultado.filter(
        (sol) =>
          sol.razon?.toLowerCase().includes(terminoBusqueda) ||
          sol.tipo_solicitud?.toLowerCase().includes(terminoBusqueda)
      );
    }

    // Filtrar por estado
    if (filtroEstado !== 'todos') {
      resultado = resultado.filter((sol) => sol.estado === filtroEstado);
    }

    establecerSolicitudesFiltradas(resultado);
  };

  const abrirDetalleSolicitud = (solicitud: LeaveRequest) => {
    establecerSolicitudSeleccionada(solicitud);
    establecerModalDetalle(true);
  };

  const aprobarSolicitud = async (id: string) => {
    try {
      await solicitudesService.approve(id);
      establecerModalDetalle(false);
      cargarSolicitudes();
    } catch (error) {
      console.error('Error al aprobar solicitud:', error);
      alert(t('rrhh.requests.errors.approve'));
    }
  };

  const rechazarSolicitud = async (id: string, razon: string = t('rrhh.requests.modal.unspecified')) => {
    try {
      await solicitudesService.reject(id, razon);
      establecerModalDetalle(false);
      cargarSolicitudes();
    } catch (error) {
      console.error('Error al rechazar solicitud:', error);
      alert(t('rrhh.requests.errors.reject'));
    }
  };

  const calcularEstadisticas = () => {
    const pendientes = solicitudes.filter((s) => s.estado === 'pendiente').length;
    const aprobadas = solicitudes.filter((s) => s.estado === 'aprobado').length;
    const rechazadas = solicitudes.filter((s) => s.estado === 'rechazado').length;

    return {
      pendientes,
      aprobadas,
      rechazadas,
      total: solicitudes.length,
    };
  };

  const estadisticas = calcularEstadisticas();

  const obtenerColorEstado = (estado: string) => {
    switch (estado) {
      case 'aprobado':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'rechazado':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'pendiente':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400';
    }
  };

  const obtenerIconoEstado = (estado: string) => {
    switch (estado) {
      case 'aprobado':
        return <CheckCircle size={16} />;
      case 'rechazado':
        return <XCircle size={16} />;
      case 'pendiente':
        return <Clock size={16} />;
      default:
        return null;
    }
  };

  const exportarSolicitudes = () => {
    const encabezados = [
      t('rrhh.requests.table.requestDate'),
      t('rrhh.requests.table.type'),
      t('rrhh.requests.table.employee'),
      t('rrhh.requests.table.start'),
      t('rrhh.requests.table.end'),
      t('rrhh.requests.table.days'),
      t('rrhh.requests.table.status'),
      t('rrhh.requests.table.reason')
    ];
    const filas = solicitudesFiltradas.map((sol) => [
      sol.fecha_solicitud,
      sol.tipo_solicitud || 'N/A',
      `Usuario ${sol.user}`,
      sol.fecha_inicio,
      sol.fecha_fin,
      sol.dias_solicitados || 'N/A',
      sol.estado || 'N/A',
      sol.razon || '',
    ]);

    const csv = [encabezados, ...filas].map((fila) => fila.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solicitudes_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">{t('rrhh.requests.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('rrhh.requests.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {t('rrhh.requests.subtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={exportarSolicitudes}>
            <Download size={16} /> {t('rrhh.requests.export')}
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">{t('rrhh.requests.stats.total')}</p>
              <h3 className="text-3xl font-bold">{estadisticas.total}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <FileText size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm mb-1">{t('rrhh.requests.stats.pending')}</p>
              <h3 className="text-3xl font-bold">{estadisticas.pendientes}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Clock size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">{t('rrhh.requests.stats.approved')}</p>
              <h3 className="text-3xl font-bold">{estadisticas.aprobadas}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <CheckCircle size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm mb-1">{t('rrhh.requests.stats.rejected')}</p>
              <h3 className="text-3xl font-bold">{estadisticas.rechazadas}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <XCircle size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Barra de búsqueda y filtros */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder={t('rrhh.requests.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={filtroEstado === 'todos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('todos')}
            >
              {t('rrhh.requests.filters.all')}
            </Button>
            <Button
              variant={filtroEstado === 'pendiente' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('pendiente')}
            >
              {t('rrhh.requests.filters.pending')}
            </Button>
            <Button
              variant={filtroEstado === 'aprobado' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('aprobado')}
            >
              {t('rrhh.requests.filters.approved')}
            </Button>
            <Button
              variant={filtroEstado === 'rechazado' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('rechazado')}
            >
              {t('rrhh.requests.filters.rejected')}
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabla de solicitudes */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  {t('rrhh.requests.table.employee')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  {t('rrhh.requests.table.type')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  {t('rrhh.requests.table.requestDate')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  {t('rrhh.requests.table.period')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  {t('rrhh.requests.table.days')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  {t('rrhh.requests.table.status')}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  {t('rrhh.requests.table.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {solicitudesFiltradas.map((solicitud) => (
                <tr
                  key={solicitud.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                  onClick={() => abrirDetalleSolicitud(solicitud)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Usuario {solicitud.user}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-3 py-1 text-xs rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                      {solicitud.tipo_solicitud || 'Permiso'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                    {new Date(solicitud.fecha_solicitud).toLocaleDateString(t('common.locale', { defaultValue: 'es-EC' }))}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-slate-400" />
                      {new Date(solicitud.fecha_inicio).toLocaleDateString(t('common.locale', { defaultValue: 'es-EC' }), {
                        day: '2-digit',
                        month: 'short',
                      })}{' '}
                      -{' '}
                      {new Date(solicitud.fecha_fin).toLocaleDateString(t('common.locale', { defaultValue: 'es-EC' }), {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900 dark:text-white">
                    {solicitud.dias_solicitados || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 inline-flex items-center gap-1 text-xs font-semibold rounded-full ${obtenerColorEstado(solicitud.estado || 'pendiente')}`}>
                      {obtenerIconoEstado(solicitud.estado || 'pendiente')}
                      {t(`rrhh.requests.filters.${solicitud.estado || 'pending'}`)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {solicitud.estado === 'pendiente' && (
                      <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-600 hover:text-green-700"
                          onClick={() => aprobarSolicitud(solicitud.id)}
                        >
                          <CheckCircle size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => rechazarSolicitud(solicitud.id)}
                        >
                          <XCircle size={16} />
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {solicitudesFiltradas.length === 0 && (
            <div className="text-center py-12">
              <FileText size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <p className="text-slate-400">{t('rrhh.requests.empty')}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Modal de Detalle de Solicitud */}
      <Modal
        isOpen={modalDetalle}
        onClose={() => establecerModalDetalle(false)}
        title={t('rrhh.requests.modal.title')}
      >
        {solicitudSeleccionada && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{t('rrhh.requests.modal.employee')}</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Usuario {solicitudSeleccionada.user}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{t('rrhh.requests.modal.type')}</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {solicitudSeleccionada.tipo_solicitud || 'Permiso'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{t('rrhh.requests.modal.startDate')}</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {new Date(solicitudSeleccionada.fecha_inicio).toLocaleDateString(t('common.locale', { defaultValue: 'es-EC' }))}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{t('rrhh.requests.modal.endDate')}</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {new Date(solicitudSeleccionada.fecha_fin).toLocaleDateString(t('common.locale', { defaultValue: 'es-EC' }))}
                </p>
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t('rrhh.requests.modal.daysRequested')}</p>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {solicitudSeleccionada.dias_solicitados || t('rrhh.requests.modal.na')}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t('rrhh.requests.modal.reason')}</p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {solicitudSeleccionada.razon || t('rrhh.requests.modal.unspecified')}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t('rrhh.requests.modal.status')}</p>
              <span className={`inline-flex items-center gap-2 px-3 py-1 text-sm font-semibold rounded-full ${obtenerColorEstado(solicitudSeleccionada.estado || 'pendiente')}`}>
                {obtenerIconoEstado(solicitudSeleccionada.estado || 'pendiente')}
                {solicitudSeleccionada.estado ? solicitudSeleccionada.estado.charAt(0).toUpperCase() + solicitudSeleccionada.estado.slice(1) : t('rrhh.requests.filters.pending')}
              </span>
            </div>

            {solicitudSeleccionada.estado === 'pendiente' && (
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-700">
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => rechazarSolicitud(solicitudSeleccionada.id)}
                >
                  <XCircle size={16} /> {t('rrhh.requests.modal.reject')}
                </Button>
                <Button className="gap-2" onClick={() => aprobarSolicitud(solicitudSeleccionada.id)}>
                  <CheckCircle size={16} /> {t('rrhh.requests.modal.approve')}
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SolicitudesPage;
