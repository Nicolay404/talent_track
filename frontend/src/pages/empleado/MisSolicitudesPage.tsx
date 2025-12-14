import React, { useState, useEffect } from 'react';
import { PlusCircle, Clock, CheckCircle, XCircle, Calendar, FileText } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { serviciosAPI } from '../../services/serviciosAPI';
import { useAuth } from '../../hooks/useAuth';
import { LeaveRequest } from '../../types';

const MisSolicitudesPage: React.FC = () => {
  const { usuario } = useAuth();
  const [solicitudes, establecerSolicitudes] = useState<LeaveRequest[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [mostrarModal, establecerMostrarModal] = useState(false);
  const [solicitudSeleccionada, establecerSolicitudSeleccionada] = useState<LeaveRequest | null>(null);
  const [filtroEstado, establecerFiltroEstado] = useState<string>('todas');
  const [busqueda, establecerBusqueda] = useState('');

  const [formularioNuevo, establecerFormularioNuevo] = useState({
    tipo_solicitud: 'vacaciones',
    fecha_inicio: '',
    fecha_fin: '',
    razon: '',
  });

  useEffect(() => {
    if (usuario) {
      cargarSolicitudes();
    }
  }, [usuario]);

  const cargarSolicitudes = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.solicitudes.listarSolicitudes();
      // Filtrar solo las solicitudes del usuario actual
      const misSolicitudes = datos.filter(s => s.userId === usuario?.id);
      establecerSolicitudes(misSolicitudes);
    } catch (error) {
      console.error('Error al cargar solicitudes:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const calcularEstadisticas = () => {
    const total = solicitudes.length;
    const pendientes = solicitudes.filter(s => s.estado === 'pendiente').length;
    const aprobadas = solicitudes.filter(s => s.estado === 'aprobado').length;
    const rechazadas = solicitudes.filter(s => s.estado === 'rechazado').length;

    return { total, pendientes, aprobadas, rechazadas };
  };

  const estadisticas = calcularEstadisticas();

  const solicitudesFiltradas = solicitudes.filter(solicitud => {
    const cumpleFiltroEstado = filtroEstado === 'todas' || solicitud.estado === filtroEstado;
    const cumpleBusqueda = (solicitud.tipo_solicitud?.toLowerCase() || '').includes(busqueda.toLowerCase()) ||
                           (solicitud.razon?.toLowerCase() || '').includes(busqueda.toLowerCase());
    return cumpleFiltroEstado && cumpleBusqueda;
  });

  const crearSolicitud = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await serviciosAPI.solicitudes.crearSolicitud({
        ...formularioNuevo,
        userId: usuario?.id,
        estado: 'pendiente',
        fecha_solicitud: new Date().toISOString().split('T')[0],
        dias_solicitados: calcularDiasSolicitados(formularioNuevo.fecha_inicio, formularioNuevo.fecha_fin),
      });
      establecerMostrarModal(false);
      establecerFormularioNuevo({
        tipo_solicitud: 'vacaciones',
        fecha_inicio: '',
        fecha_fin: '',
        razon: '',
      });
      cargarSolicitudes();
    } catch (error) {
      console.error('Error al crear solicitud:', error);
    }
  };

  const calcularDiasSolicitados = (inicio: string, fin: string): number => {
    const fechaInicio = new Date(inicio);
    const fechaFin = new Date(fin);
    const dias = Math.ceil((fechaFin.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return dias;
  };

  const obtenerIconoEstado = (estado: string) => {
    switch (estado) {
      case 'aprobado':
        return <CheckCircle size={18} className="text-green-500" />;
      case 'rechazado':
        return <XCircle size={18} className="text-red-500" />;
      default:
        return <Clock size={18} className="text-yellow-500" />;
    }
  };

  const obtenerColorEstado = (estado: string) => {
    switch (estado) {
      case 'aprobado':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'rechazado':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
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
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mis Solicitudes</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Gestiona tus solicitudes de permisos y vacaciones
          </p>
        </div>
        <Button onClick={() => establecerMostrarModal(true)}>
          <PlusCircle size={18} className="mr-2" />
          Nueva Solicitud
        </Button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total Solicitudes</p>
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

      {/* Filtros y Búsqueda */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Buscar por tipo o razón..."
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {solicitudesFiltradas.map((solicitud) => (
          <Card key={solicitud.id} className="hover:shadow-lg transition-shadow">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {obtenerIconoEstado(solicitud.estado || 'pendiente')}
                  <h4 className="font-semibold text-slate-900 dark:text-white capitalize">
                    {solicitud.tipo_solicitud}
                  </h4>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${obtenerColorEstado(solicitud.estado || 'pendiente')}`}>
                  {solicitud.estado}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Calendar size={14} />
                  <span>
                    {new Date(solicitud.fecha_inicio).toLocaleDateString('es-EC')} - {new Date(solicitud.fecha_fin).toLocaleDateString('es-EC')}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <Clock size={14} />
                  <span>{solicitud.dias_solicitados} días</span>
                </div>
              </div>

              <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                {solicitud.razon}
              </p>

              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  establecerSolicitudSeleccionada(solicitud);
                  establecerMostrarModal(true);
                }}
              >
                Ver Detalles
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {solicitudesFiltradas.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <FileText size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-400">No hay solicitudes para mostrar</p>
          </div>
        </Card>
      )}

      {/* Modal Nueva Solicitud / Detalle */}
      <Modal
        isOpen={mostrarModal}
        onClose={() => {
          establecerMostrarModal(false);
          establecerSolicitudSeleccionada(null);
          establecerFormularioNuevo({
            tipo_solicitud: 'vacaciones',
            fecha_inicio: '',
            fecha_fin: '',
            razon: '',
          });
        }}
        title={solicitudSeleccionada ? 'Detalle de Solicitud' : 'Nueva Solicitud'}
      >
        {solicitudSeleccionada ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Estado:</span>
              <span className={`px-3 py-1 text-sm rounded-full ${obtenerColorEstado(solicitudSeleccionada.estado || 'pendiente')}`}>
                {solicitudSeleccionada.estado}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Tipo de Solicitud:</p>
              <p className="text-slate-900 dark:text-white capitalize">{solicitudSeleccionada.tipo_solicitud}</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Periodo:</p>
              <p className="text-slate-900 dark:text-white">
                {new Date(solicitudSeleccionada.fecha_inicio).toLocaleDateString('es-EC')} - {new Date(solicitudSeleccionada.fecha_fin).toLocaleDateString('es-EC')}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Días Solicitados:</p>
              <p className="text-slate-900 dark:text-white">{solicitudSeleccionada.dias_solicitados} días</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Razón:</p>
              <p className="text-slate-900 dark:text-white">{solicitudSeleccionada.razon}</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Fecha de Solicitud:</p>
              <p className="text-slate-900 dark:text-white">
                {new Date(solicitudSeleccionada.fecha_solicitud).toLocaleDateString('es-EC')}
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={crearSolicitud} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Tipo de Solicitud
              </label>
              <select
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                value={formularioNuevo.tipo_solicitud}
                onChange={(e) => establecerFormularioNuevo({ ...formularioNuevo, tipo_solicitud: e.target.value })}
                required
              >
                <option value="vacaciones">Vacaciones</option>
                <option value="permiso">Permiso</option>
                <option value="licencia_medica">Licencia Médica</option>
                <option value="calamidad">Calamidad Doméstica</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Fecha Inicio
              </label>
              <Input
                type="date"
                value={formularioNuevo.fecha_inicio}
                onChange={(e) => establecerFormularioNuevo({ ...formularioNuevo, fecha_inicio: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Fecha Fin
              </label>
              <Input
                type="date"
                value={formularioNuevo.fecha_fin}
                onChange={(e) => establecerFormularioNuevo({ ...formularioNuevo, fecha_fin: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Razón
              </label>
              <textarea
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                rows={4}
                value={formularioNuevo.razon}
                onChange={(e) => establecerFormularioNuevo({ ...formularioNuevo, razon: e.target.value })}
                placeholder="Describe la razón de tu solicitud..."
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  establecerMostrarModal(false);
                  establecerFormularioNuevo({
                    tipo_solicitud: 'vacaciones',
                    fecha_inicio: '',
                    fecha_fin: '',
                    razon: '',
                  });
                }}
              >
                Cancelar
              </Button>
              <Button type="submit">
                Crear Solicitud
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default MisSolicitudesPage;
