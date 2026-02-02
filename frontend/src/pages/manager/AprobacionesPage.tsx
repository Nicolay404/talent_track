import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, FileText, User, Calendar, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosAPI } from '../../services/serviciosAPI';
import { LeaveRequest } from '../../types';

const AprobacionesPage: React.FC = () => {
  const [solicitudes, establecerSolicitudes] = useState<LeaveRequest[]>([]);
  const [solicitudesFiltradas, establecerSolicitudesFiltradas] = useState<LeaveRequest[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroEstado, establecerFiltroEstado] = useState<'todas' | 'pendiente' | 'aprobado' | 'rechazado'>('pendiente');
  const [cargando, establecerCargando] = useState(true);
  const [modalDetalle, establecerModalDetalle] = useState(false);
  const [solicitudSeleccionada, establecerSolicitudSeleccionada] = useState<LeaveRequest | null>(null);
  const [razonRechazo, establecerRazonRechazo] = useState('');
  const [tipoAccionModal, establecerTipoAccionModal] = useState<'ver' | 'aprobar' | 'rechazar'>('ver');

  useEffect(() => {
    cargarSolicitudes();
  }, []);

  useEffect(() => {
    filtrarSolicitudes();
  }, [solicitudes, busqueda, filtroEstado]);

  const cargarSolicitudes = async () => {
    try {
      establecerCargando(true);
      // Cargar solicitudes reales del módulo HR
      const datos = await serviciosAPI.solicitudes.listarSolicitudes();
      establecerSolicitudes(datos);
    } catch (error) {
      console.error('Error al cargar solicitudes:', error);
      toast.error('Error al cargar solicitudes');
    } finally {
      establecerCargando(false);
    }
  };

  const filtrarSolicitudes = () => {
    let resultado = solicitudes;

    if (busqueda) {
      const terminoBusqueda = busqueda.toLowerCase();
      resultado = resultado.filter(
        (sol) =>
          sol.razon?.toLowerCase().includes(terminoBusqueda) ||
          sol.tipo_solicitud?.toLowerCase().includes(terminoBusqueda)
      );
    }

    if (filtroEstado !== 'todas') {
      const mapeo: Record<string, string> = {
        'pendiente': 'PENDIENTE',
        'aprobado': 'APROBADO',
        'rechazado': 'RECHAZADO'
      };
      resultado = resultado.filter((sol) => sol.estado === mapeo[filtroEstado]);
    }

    establecerSolicitudesFiltradas(resultado);
  };

  const abrirDetalle = (solicitud: LeaveRequest, modo: 'ver' | 'aprobar' | 'rechazar' = 'ver') => {
    establecerSolicitudSeleccionada(solicitud);
    establecerRazonRechazo('');
    establecerTipoAccionModal(modo);
    establecerModalDetalle(true);
  };

  const aprobarSolicitud = async (solicitud?: LeaveRequest) => {
    const solicitudObjetivo = solicitud ?? solicitudSeleccionada;
    if (!solicitudObjetivo) return;
    if (!solicitudObjetivo.id) {
      toast.error('No se pudo identificar la solicitud a aprobar.');
      return;
    }

    try {
      // Pasar la razón (comentario) también al aprobar si existe
      await serviciosAPI.solicitudes.aprobarSolicitud(solicitudObjetivo.id, razonRechazo);

      // Si la solicitud es de cambio de horario, refrescar registros de asistencia relacionados
      const tipo = (solicitudObjetivo.tipo_solicitud || '').toLowerCase();
      if (tipo.includes('horario') || tipo.includes('turno') || tipo.includes('schedule')) {
        try {
          const usuarioId = (solicitudObjetivo.userId || solicitudObjetivo.user || '').toString();
          const registros = await serviciosAPI.asistencia.listarRegistros({
            usuarioId,
            fechaInicio: solicitudObjetivo.fecha_inicio,
            fechaFin: solicitudObjetivo.fecha_fin,
          });
          toast.info(`Se detectaron ${registros.length} registros de asistencia potencialmente afectados.`);
        } catch (e) {
          console.warn('No se pudieron obtener registros de asistencia tras aprobar cambio de horario', e);
        }
      }

      establecerModalDetalle(false);
      cargarSolicitudes();
      toast.success('Solicitud aprobada correctamente');
    } catch (error: any) {
      console.error('Error al aprobar solicitud:', error);
      const mensaje = error.response?.data?.detail || error.response?.data?.error || 'Error al aprobar la solicitud';
      alert(mensaje);
    }
  };

  const rechazarSolicitud = async () => {
    if (!solicitudSeleccionada) return;

    try {
      await serviciosAPI.solicitudes.rechazarSolicitud(solicitudSeleccionada.id, razonRechazo);
      establecerModalDetalle(false);
      cargarSolicitudes();
      toast.info('Solicitud rechazada');
    } catch (error: any) {
      console.error('Error al rechazar solicitud:', error);
      const mensaje = error.response?.data?.detail || error.response?.data?.error || 'Error al rechazar la solicitud';
      alert(mensaje);
    }
  };

  const calcularEstadisticas = () => {
    const pendientes = solicitudes.filter((s) => s.estado?.toUpperCase() === 'PENDIENTE').length;
    const aprobadas = solicitudes.filter((s) => s.estado?.toUpperCase() === 'APROBADO').length;
    const rechazadas = solicitudes.filter((s) => s.estado?.toUpperCase() === 'RECHAZADO').length;

    return { pendientes, aprobadas, rechazadas, total: solicitudes.length };
  };

  const estadisticas = calcularEstadisticas();

  const obtenerColorEstado = (estado: string) => {
    switch (estado?.toUpperCase()) {
      case 'APROBADO':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'RECHAZADO':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'PENDIENTE':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400';
    }
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando solicitudes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Aprobaciones</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Gestiona las solicitudes de tu equipo
          </p>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total</p>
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
              <p className="text-yellow-100 text-sm mb-1">Pendientes</p>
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
              <p className="text-green-100 text-sm mb-1">Aprobadas</p>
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
              <p className="text-red-100 text-sm mb-1">Rechazadas</p>
              <h3 className="text-3xl font-bold">{estadisticas.rechazadas}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <XCircle size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Buscar solicitudes..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={filtroEstado === 'todas' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('todas')}
            >
              Todas
            </Button>
            <Button
              variant={filtroEstado === 'pendiente' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('pendiente')}
            >
              Pendientes
            </Button>
            <Button
              variant={filtroEstado === 'aprobado' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('aprobado')}
            >
              Aprobadas
            </Button>
            <Button
              variant={filtroEstado === 'rechazado' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('rechazado')}
            >
              Rechazadas
            </Button>
          </div>
        </div>
      </Card>

      {/* Lista de Solicitudes */}
      <div className="grid grid-cols-1 gap-4">
        {solicitudesFiltradas.map((solicitud) => (
          <div key={solicitud.id} onClick={() => abrirDetalle(solicitud, 'ver')} className="cursor-pointer">
            <Card className="hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {solicitud.tipo_solicitud || 'Solicitud de Permiso'}
                  </h3>
                  <span className={`px-3 py-1 text-xs rounded-full ${obtenerColorEstado(solicitud.estado || 'PENDIENTE')}`}>
                    {solicitud.estado === 'APROBADO'
                      ? 'Aprobado'
                      : solicitud.estado === 'RECHAZADO'
                      ? 'Rechazado'
                      : 'Pendiente'}
                  </span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                  {solicitud.razon || 'Sin razón especificada'}
                </p>

                <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1">
                    <User size={14} />
                    <span>Usuario {solicitud.user}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar size={14} />
                    <span>
                      {new Date(solicitud.fecha_inicio).toLocaleDateString('es-EC', {
                        day: '2-digit',
                        month: 'short',
                      })}{' '}
                      -{' '}
                      {new Date(solicitud.fecha_fin).toLocaleDateString('es-EC', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </span>
                  </div>
                  {solicitud.dias_solicitados && (
                    <span className="font-medium">{solicitud.dias_solicitados} días</span>
                  )}
                </div>
              </div>

              {solicitud.estado === 'PENDIENTE' && (
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto" onClick={(e) => e.stopPropagation()}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 text-green-600 hover:text-green-700"
                    onClick={() => {
                      abrirDetalle(solicitud, 'aprobar');
                    }}
                  >
                    <CheckCircle size={16} /> Aprobar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 text-red-600 hover:text-red-700"
                    onClick={() => abrirDetalle(solicitud, 'rechazar')}
                  >
                    <XCircle size={16} /> Rechazar
                  </Button>
                </div>
              )}
            </div>
            </Card>
          </div>
        ))}
      </div>

      {solicitudesFiltradas.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <FileText size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-400">No hay solicitudes pendientes</p>
          </div>
        </Card>
      )}

      {/* Modal de Detalle */}
      <Modal 
        isOpen={modalDetalle} 
        onClose={() => establecerModalDetalle(false)} 
        title={
          tipoAccionModal === 'aprobar' ? 'Confirmar Aprobación' : 
          tipoAccionModal === 'rechazar' ? 'Confirmar Rechazo' : 
          'Detalle de Solicitud'
        }
      >
        {solicitudSeleccionada && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Empleado</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Usuario {solicitudSeleccionada.user}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Tipo</p>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {solicitudSeleccionada.tipo_solicitud || 'Permiso'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Período</p>
              <div className="flex items-center gap-2 text-sm text-slate-900 dark:text-white">
                <Calendar size={16} className="text-slate-400" />
                {new Date(solicitudSeleccionada.fecha_inicio).toLocaleDateString('es-EC')} -{' '}
                {new Date(solicitudSeleccionada.fecha_fin).toLocaleDateString('es-EC')}
                {solicitudSeleccionada.dias_solicitados && (
                  <span className="ml-2 font-medium">({solicitudSeleccionada.dias_solicitados} días)</span>
                )}
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Razón</p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {solicitudSeleccionada.razon || 'Sin especificar'}
              </p>
            </div>

            {solicitudSeleccionada.estado === 'PENDIENTE' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    {tipoAccionModal === 'rechazar' ? 'Motivo del Rechazo' : 'Comentarios del Manager (opcional)'}
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                    rows={3}
                    value={razonRechazo}
                    onChange={(e) => establecerRazonRechazo(e.target.value)}
                    placeholder={tipoAccionModal === 'rechazar' ? "Indique por qué se rechaza..." : "Ingrese comentarios adicionales..."}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-700">
                  <Button variant="ghost" onClick={() => establecerModalDetalle(false)}>
                    Cancelar
                  </Button>
                  
                  {tipoAccionModal === 'rechazar' && (
                    <Button variant="danger" className="gap-2" onClick={rechazarSolicitud}>
                      <XCircle size={16} /> Confirmar Rechazo
                    </Button>
                  )}

                  {tipoAccionModal === 'aprobar' && (
                    <Button className="gap-2" onClick={() => aprobarSolicitud()}>
                      <CheckCircle size={16} /> Confirmar Aprobación
                    </Button>
                  )}

                  {tipoAccionModal === 'ver' && (
                    <>
                      <Button variant="danger" className="gap-2" onClick={() => establecerTipoAccionModal('rechazar')}>
                        <XCircle size={16} /> Rechazar
                      </Button>
                      <Button className="gap-2" onClick={() => establecerTipoAccionModal('aprobar')}>
                        <CheckCircle size={16} /> Aprobar
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}

            {solicitudSeleccionada.estado !== 'PENDIENTE' && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 space-y-4">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-1 text-sm font-semibold rounded-full ${obtenerColorEstado(
                    solicitudSeleccionada.estado || 'PENDIENTE'
                  )}`}
                >
                  {solicitudSeleccionada.estado === 'APROBADO' ? (
                    <>
                      <CheckCircle size={16} /> Aprobado
                    </>
                  ) : (
                    <>
                      <XCircle size={16} /> Rechazado
                    </>
                  )}
                </span>
                
                {solicitudSeleccionada.comentarios_gestion && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700">
                    <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mb-1">Comentarios:</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{solicitudSeleccionada.comentarios_gestion}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AprobacionesPage;
