import React, { useState, useEffect } from 'react';
import { Users, Mail, Phone, Calendar, TrendingUp, Award, Search, Filter, MapPin, Briefcase, Shield, Clock } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosAPI } from '../../services/serviciosAPI';
import { User, KPI } from '../../types';

const EquipoPage: React.FC = () => {
  const [miembrosEquipo, establecerMiembrosEquipo] = useState<User[]>([]);
  const [miembrosFiltrados, establecerMiembrosFiltrados] = useState<User[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [cargando, establecerCargando] = useState(true);
  const [miembroSeleccionado, establecerMiembroSeleccionado] = useState<User | null>(null);
  const [imagenesErroneas, establecerImagenesErroneas] = useState<Record<string, boolean>>({});

  useEffect(() => {
    cargarMiembrosEquipo();
  }, []);

  useEffect(() => {
    filtrarMiembros();
  }, [miembrosEquipo, busqueda]);

  const manejarErrorImagen = (id: string) => {
    establecerImagenesErroneas(prev => ({ ...prev, [id]: true }));
  };

  const cargarMiembrosEquipo = async () => {
    try {
      establecerCargando(true);
      // 1. Obtener mi perfil para saber mi ID de empleado (Manager)
      const miPerfil = await serviciosAPI.empleados.obtenerMiPerfil();
      
      // 2. Cargar mi equipo real filtrado por manager_id
      const equipo = await serviciosAPI.empleados.listarEmpleados({ manager_id: miPerfil.id });
      establecerMiembrosEquipo(equipo);
    } catch (error) {
      console.error('Error al cargar miembros del equipo:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const filtrarMiembros = () => {
    if (!busqueda) {
      establecerMiembrosFiltrados(miembrosEquipo);
      return;
    }

    const terminoBusqueda = busqueda.toLowerCase();
    const resultado = miembrosEquipo.filter(
      (miembro: any) =>
        miembro.nombre_completo?.toLowerCase().includes(terminoBusqueda) ||
        miembro.email?.toLowerCase().includes(terminoBusqueda) ||
        miembro.nombres?.toLowerCase().includes(terminoBusqueda) ||
        miembro.apellidos?.toLowerCase().includes(terminoBusqueda)
    );
    establecerMiembrosFiltrados(resultado);
  };

  const calcularEstadisticas = () => {
    return {
      totalMiembros: miembrosEquipo.length,
      activos: miembrosEquipo.filter(m => m.is_active).length,
      rendimientoPromedio: 87, // TODO: Calcular desde KPIs reales
    };
  };

  const estadisticas = calcularEstadisticas();

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando equipo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mi Equipo</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Gestión y seguimiento de tu equipo de trabajo
          </p>
        </div>
      </div>

      {/* Estadísticas del Equipo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total Miembros</p>
              <h3 className="text-3xl font-bold">{estadisticas.totalMiembros}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Users size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Activos</p>
              <h3 className="text-3xl font-bold">{estadisticas.activos}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <TrendingUp size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">Rendimiento Promedio</p>
              <h3 className="text-3xl font-bold">{estadisticas.rendimientoPromedio}%</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Award size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Barra de búsqueda */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Buscar miembro del equipo..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {/* Grid de Miembros del Equipo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {miembrosFiltrados.map((miembro) => (
          <Card key={miembro.id} className="hover:shadow-lg transition-shadow">
            <div className="flex flex-col items-center text-center">
              {/* Avatar */}
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-2xl font-bold mb-4 overflow-hidden">
                {(miembro as any).foto_url && !imagenesErroneas[miembro.id] ? (
                  <img 
                    src={(miembro as any).foto_url} 
                    alt={(miembro as any).nombre_completo} 
                    className="w-full h-full object-cover" 
                    onError={() => manejarErrorImagen(miembro.id)}
                  />
                ) : (
                  (miembro as any).nombres?.charAt(0) || 'U'
                )}
              </div>

              {/* Información */}
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                {(miembro as any).nombre_completo}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                {(miembro as any).cargo || 'Empleado'}
              </p>

              {/* Estado */}
              <span
                className={`px-3 py-1 text-xs rounded-full mb-4 ${
                  (miembro as any).estado === 'ACTIVO'
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400'
                }`}
              >
                {(miembro as any).estado === 'ACTIVO' ? 'Activo' : (miembro as any).estado || 'Inactivo'}
              </span>

              {/* Contacto */}
              <div className="w-full space-y-2 mb-4">
                {miembro.email && (
                  <div className="flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Mail size={14} />
                    <span className="truncate">{miembro.email}</span>
                  </div>
                )}
                {(miembro as any).telefono && (
                  <div className="flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Phone size={14} />
                    <span>{(miembro as any).telefono}</span>
                  </div>
                )}
                {(miembro as any).fecha_ingreso && (
                  <div className="flex items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <Calendar size={14} />
                    <span>
                      Desde {new Date((miembro as any).fecha_ingreso).toLocaleDateString('es-EC', { 
                        month: 'short', 
                        year: 'numeric' 
                      })}
                    </span>
                  </div>
                )}
              </div>

              {/* Botón de Acción */}
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => establecerMiembroSeleccionado(miembro)}
              >
                Ver Detalles
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {miembrosFiltrados.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <Users size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-400">No se encontraron miembros del equipo</p>
          </div>
        </Card>
      )}

      {/* Modal de Detalles del Miembro */}
      <Modal
        isOpen={!!miembroSeleccionado}
        onClose={() => establecerMiembroSeleccionado(null)}
        title="Detalles del Empleado"
        size="lg"
      >
        {miembroSeleccionado && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-3xl font-bold overflow-hidden shrink-0">
                {(miembroSeleccionado as any).foto_url && !imagenesErroneas[miembroSeleccionado.id] ? (
                  <img 
                    src={(miembroSeleccionado as any).foto_url} 
                    alt={(miembroSeleccionado as any).nombre_completo} 
                    className="w-full h-full object-cover" 
                    onError={() => manejarErrorImagen(miembroSeleccionado.id)}
                  />
                ) : (
                  (miembroSeleccionado as any).nombres?.charAt(0) || 'U'
                )}
              </div>
              <div className="text-center sm:text-left flex-1">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                  {(miembroSeleccionado as any).nombre_completo || `${(miembroSeleccionado as any).nombres} ${(miembroSeleccionado as any).apellidos}`}
                </h3>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2 mb-3">
                  <span className="px-3 py-1 bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400 text-xs font-semibold rounded-full flex items-center gap-1.5">
                    <Briefcase size={12} />
                    {(miembroSeleccionado as any).cargo || 'Empleado'}
                  </span>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full flex items-center gap-1.5 ${
                    (miembroSeleccionado as any).estado === 'ACTIVO'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400'
                  }`}>
                    {(miembroSeleccionado as any).estado === 'ACTIVO' ? 'Activo' : (miembroSeleccionado as any).estado || 'Inactivo'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Información de Contacto</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                      <Mail size={16} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Correo Electrónico</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white font-mono break-all">{miembroSeleccionado.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                      <Phone size={16} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Teléfono</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{(miembroSeleccionado as any).telefono || 'No registrado'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                      <MapPin size={16} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Ubicación</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{(miembroSeleccionado as any).direccion || 'No registrado'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Información Laboral</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                      <Calendar size={16} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Fecha de Ingreso</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {(miembroSeleccionado as any).fecha_ingreso 
                          ? new Date((miembroSeleccionado as any).fecha_ingreso).toLocaleDateString('es-EC', { 
                              day: 'numeric',
                              month: 'long', 
                              year: 'numeric' 
                            }) 
                          : 'No registrada'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                      <Shield size={16} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">ID Empleado</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white font-mono">{(miembroSeleccionado as any).codigo_empleado || miembroSeleccionado.id.slice(0, 8)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                      <Clock size={16} />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Último Acceso</p>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {miembroSeleccionado.ultimo_acceso 
                          ? new Date(miembroSeleccionado.ultimo_acceso).toLocaleString('es-EC') 
                          : 'Nunca'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button onClick={() => establecerMiembroSeleccionado(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default EquipoPage;
