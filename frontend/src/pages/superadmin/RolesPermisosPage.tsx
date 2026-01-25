import React, { useState, useEffect } from 'react';
import { 
  Shield, Users, Edit2, Save, 
  Briefcase, UserCheck, User, Eye, 
  Power, PowerOff, CheckCircle2, XCircle
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';
import { toast } from 'react-toastify';

interface Rol {
  id: number;
  nombre: string;
  descripcion: string;
  permisos_asignados: Permiso[];
  usuarios_count: number;
  estado?: 'activo' | 'inactivo';
}

interface Permiso {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  activo: boolean;
}

interface PlantillaPermiso {
  id: number;
  codigo: string;
  descripcion: string | null;
}

interface PlantillaRol {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  permisos: PlantillaPermiso[];
  permisos_count: number;
}

const RolesPermisosPage: React.FC = () => {
  const [roles, setRoles] = useState<Rol[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [tabActiva, setTabActiva] = useState<'equipo' | 'plantillas'>('equipo');
  const [rolSeleccionado, setRolSeleccionado] = useState<Rol | null>(null);
  const [modalPermisos, setModalPermisos] = useState(false);
  const [permisosSeleccionados, setPermisosSeleccionados] = useState<number[]>([]);
  const [guardando, setGuardando] = useState(false);

  const [plantillasRoles, setPlantillasRoles] = useState<PlantillaRol[]>([]);
  const [cargandoPlantillas, setCargandoPlantillas] = useState(false);
  const [plantillasCargadas, setPlantillasCargadas] = useState(false);
  const [plantillaSeleccionada, setPlantillaSeleccionada] = useState<PlantillaRol | null>(null);
  const [modalPlantilla, setModalPlantilla] = useState(false);
  const [permisosPlantillaSeleccionados, setPermisosPlantillaSeleccionados] = useState<number[]>([]);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [rolesData, categoriasData] = await Promise.all([
        serviciosExtendidos.rolesPermisos.listarRoles(),
        serviciosExtendidos.rolesPermisos.obtenerCategoriasPermisos(),
      ]);
      setRoles(rolesData);
      setCategorias(categoriasData);
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const cargarPlantillas = async () => {
    if (plantillasCargadas) return;
    try {
      setCargandoPlantillas(true);
      const data = await serviciosExtendidos.rolesPermisos.obtenerPlantillasRoles();
      setPlantillasRoles(data);
      setPlantillasCargadas(true);
    } catch (error) {
      console.error('Error cargando plantillas de roles:', error);
    } finally {
      setCargandoPlantillas(false);
    }
  };

  const abrirModalPermisos = async (rol: Rol) => {
    try {
      const data = await serviciosExtendidos.rolesPermisos.obtenerPermisosRol(rol.id);
      setRolSeleccionado(rol);
      setPermisosSeleccionados(data.permisos.map((p: Permiso) => p.id));
      setModalPermisos(true);
    } catch (error) {
      console.error('Error obteniendo permisos:', error);
    }
  };

  const abrirModalPlantilla = (plantilla: PlantillaRol) => {
    setPlantillaSeleccionada(plantilla);
    setPermisosPlantillaSeleccionados(plantilla.permisos.map((p) => p.id));
    setModalPlantilla(true);
  };

  const togglePermiso = (permisoId: number) => {
    setPermisosSeleccionados(prev => 
      prev.includes(permisoId)
        ? prev.filter(id => id !== permisoId)
        : [...prev, permisoId]
    );
  };

  const guardarPermisos = async () => {
    if (!rolSeleccionado) return;
    
    try {
      setGuardando(true);
      
      // El backend ahora maneja la sincronización total (reemplazo) en un solo POST
      await serviciosExtendidos.rolesPermisos.asignarPermisosRol(rolSeleccionado.id, permisosSeleccionados);
      
      toast.success('Permisos actualizados correctamente');
      setModalPermisos(false);
      cargarDatos();
    } catch (error) {
      console.error('Error guardando permisos:', error);
      toast.error('Error al guardar los permisos');
    } finally {
      setGuardando(false);
    }
  };

  const toggleEstadoRol = async (rol: Rol) => {
    if (rol.nombre === 'superadmin') {
      toast.warning('No se puede desactivar el rol de Super Administrador');
      return;
    }

    try {
      const nuevoEstado = rol.estado === 'inactivo' ? 'activo' : 'inactivo';
      await serviciosExtendidos.rolesPermisos.cambiarEstadoRol(rol.id, nuevoEstado);
      toast.success(`Rol ${nuevoEstado === 'activo' ? 'activado' : 'desactivado'} correctamente`);
      cargarDatos();
    } catch (error) {
      console.error('Error al cambiar estado del rol:', error);
      toast.error('No se pudo cambiar el estado del rol');
    }
  };

  const getNombreRol = (nombre: string) => {
    const nombres: Record<string, string> = {
      'superadmin': 'Super Administrador',
      'admin_rrhh': 'Administrador RRHH',
      'manager': 'Manager',
      'empleado': 'Empleado',
      'auditor': 'Auditor',
    };
    return nombres[nombre] || nombre;
  };

  const getIconoRol = (codigo: string) => {
    const c = codigo.toLowerCase();
    if (c.includes('admin')) return <Briefcase size={22} />;
    if (c.includes('manager')) return <UserCheck size={22} />;
    if (c.includes('empleado')) return <User size={22} />;
    if (c.includes('auditor')) return <Eye size={22} />;
    return <Users size={22} />;
  };

  const getModuloFromCodigo = (codigo: string): string => {
    const [modulo] = codigo.split('.') as [string, ...string[]];
    const nombres: Record<string, string> = {
      empleados: 'Empleados y RRHH',
      ausencias: 'Ausencias y Permisos',
      reportes: 'Reportes y KPIs',
      configuracion: 'Configuración',
      auditoria: 'Auditoría',
    };
    return nombres[modulo] || modulo;
  };

  const permisosPlantillaPorModulo = plantillaSeleccionada
    ? plantillaSeleccionada.permisos.reduce<Record<string, PlantillaPermiso[]>>((acc, permiso) => {
        const modulo = getModuloFromCodigo(permiso.codigo);
        if (!acc[modulo]) acc[modulo] = [];
        acc[modulo].push(permiso);
        return acc;
      }, {})
    : {};

  const togglePermisoPlantilla = (permisoId: number) => {
    setPermisosPlantillaSeleccionados((prev) =>
      prev.includes(permisoId)
        ? prev.filter((id) => id !== permisoId)
        : [...prev, permisoId]
    );
  };

  const guardarPermisosPlantilla = async () => {
    if (!plantillaSeleccionada) return;
    
    try {
      setGuardando(true);
      await serviciosExtendidos.rolesPermisos.asignarPermisosRol(plantillaSeleccionada.id, permisosPlantillaSeleccionados);
      
      toast.success('Plantilla de rol actualizada correctamente');
      setModalPlantilla(false);
      setPlantillasCargadas(false);
      cargarPlantillas();
    } catch (error) {
      console.error('Error guardando plantilla:', error);
      toast.error('No se pudo actualizar la plantilla');
    } finally {
      setGuardando(false);
    }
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
        <Shield size={32} className="text-brand-600" />
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Gestión de Roles y Permisos</h2>
          <p className="text-slate-500 dark:text-slate-400">Administra roles del sistema y asigna permisos granulares</p>
        </div>
      </div>
      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-700 mb-2">
        <button
          onClick={() => setTabActiva('equipo')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tabActiva === 'equipo'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          Equipo interno
        </button>
        <button
          onClick={() => {
            setTabActiva('plantillas');
            cargarPlantillas();
          }}
          className={`ml-4 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tabActiva === 'plantillas'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          Definición de roles (clientes)
        </button>
      </div>

      {/* TAB 1: Equipo interno */}
      {tabActiva === 'equipo' && (
        <Card title="Roles del Sistema">
          <div className="space-y-4">
            {roles.map((rol) => (
              <div
                key={rol.id}
                className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                title={rol.estado === 'inactivo' ? 'Este rol está desactivado' : ''}
              >
                <div className={`flex items-center gap-4 ${rol.estado === 'inactivo' ? 'opacity-50' : ''}`}>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    rol.estado === 'inactivo' 
                      ? 'bg-slate-200 text-slate-500' 
                      : rol.nombre === 'superadmin' ? 'bg-purple-100 text-purple-600' : 'bg-brand-100 text-brand-600'
                  }`}>
                    {getIconoRol(rol.nombre)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      {getNombreRol(rol.nombre)}
                      {rol.estado === 'inactivo' && (
                        <span className="text-[10px] uppercase font-bold text-slate-400">Desactivado</span>
                      )}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {rol.descripcion || 'Sin descripción'}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded">
                        {rol.usuarios_count} usuarios
                      </span>
                      <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                        {rol.permisos_asignados?.length || 0} permisos
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* Toggle Estado */}
                  <button
                    onClick={() => toggleEstadoRol(rol)}
                    disabled={rol.nombre === 'superadmin'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      rol.estado === 'inactivo'
                        ? 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    } ${rol.nombre === 'superadmin' ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
                  >
                    {rol.estado === 'inactivo' ? (
                      <><Power size={14} /> Inactivo</>
                    ) : (
                      <><CheckCircle2 size={14} /> Activo</>
                    )}
                  </button>

                  {/* Editar Permisos */}
                  <Button variant="outline" size="sm" onClick={() => abrirModalPermisos(rol)}>
                    <Edit2 size={16} className="mr-1" />
                    Permisos
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* TAB 2: Definición de roles para clientes */}
      {tabActiva === 'plantillas' && (
        <Card title="Roles recomendados para empresas clientes">
          {cargandoPlantillas ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plantillasRoles.map((plantilla) => (
                <div
                  key={plantilla.id}
                  className="relative p-6 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 bg-white dark:bg-slate-900 shadow-sm hover:shadow-lg transition-all flex flex-col group"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                        {getIconoRol(plantilla.codigo)}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">
                          {getNombreRol(plantilla.codigo)}
                        </h3>
                        <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
                          Plantilla de Rol
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 flex-1">
                    {plantilla.descripcion || 'Configuración estándar recomendada para este perfil en empresas clientes.'}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                    <span className="flex items-center gap-1.5 px-3 py-1 bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 rounded-full text-[11px] font-bold">
                      <Shield size={12} />
                      {plantilla.permisos_count} permisos
                    </span>
                    <Button size="sm" variant="ghost" className="text-brand-600 hover:text-brand-700 hover:bg-brand-50" onClick={() => abrirModalPlantilla(plantilla)}>
                      <Edit2 size={14} className="mr-2" />
                      Configurar
                    </Button>
                  </div>
                </div>
              ))}
              {plantillasRoles.length === 0 && !cargandoPlantillas && (
                <p className="text-sm text-slate-500 dark:text-slate-400 col-span-full">
                  No hay plantillas de roles configuradas todavía. Ejecuta el comando de seed en el backend para crearlas.
                </p>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Modal de Permisos */}
      <Modal
        isOpen={modalPermisos}
        onClose={() => setModalPermisos(false)}
        title={`Permisos para ${rolSeleccionado ? getNombreRol(rolSeleccionado.nombre) : ''}`}
      >
        {rolSeleccionado?.nombre === 'superadmin' ? (
          <div className="space-y-6">
            <div className="p-4 rounded-lg bg-brand-50 dark:bg-brand-900/30 border-l-4 border-brand-600">
              <p className="text-sm text-brand-900 dark:text-brand-100 leading-relaxed">
                <span className="font-semibold">⚡ Acceso Total del Sistema</span>
                <br />
                Este rol tiene acceso total y sin restricciones a todo el sistema. No requiere configuración de permisos granulares.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
            {categorias.map((categoria) => (
              categoria.permisos && categoria.permisos.length > 0 && (
                <div key={categoria.codigo} className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2 flex justify-between items-center">
                    {categoria.nombre}
                    <span className="text-xs font-normal text-slate-400">
                      {categoria.permisos.length} permisos
                    </span>
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {categoria.permisos.map((permiso: any) => (
                      <label
                        key={permiso.id}
                        className={`group flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition-all border ${
                          permisosSeleccionados.includes(permiso.id)
                            ? 'bg-brand-50/50 dark:bg-brand-900/20 border-brand-200 dark:border-brand-800'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={permisosSeleccionados.includes(permiso.id)}
                            onChange={() => togglePermiso(permiso.id)}
                            className="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500 transition-transform group-hover:scale-110"
                          />
                          <div>
                            <p className={`font-medium text-sm transition-colors ${
                              permisosSeleccionados.includes(permiso.id)
                                ? 'text-brand-900 dark:text-brand-100'
                                : 'text-slate-900 dark:text-white'
                            }`}>
                              {permiso.nombre || permiso.codigo}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                              {permiso.descripcion || `Permiso técnico: ${permiso.codigo}`}
                            </p>
                          </div>
                        </div>
                        {permisosSeleccionados.includes(permiso.id) && (
                          <CheckCircle2 size={16} className="text-brand-500" />
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        )}
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalPermisos(false)}>
            Cancelar
          </Button>
          {rolSeleccionado?.nombre !== 'superadmin' && (
            <Button onClick={guardarPermisos} disabled={guardando}>
              {guardando ? (
                <><div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" /> Guardando...</>
              ) : (
                <><Save size={16} className="mr-1" /> Guardar Permisos</>
              )}
            </Button>
          )}
        </div>
      </Modal>

      {/* Modal de plantilla de rol */}
      <Modal
        isOpen={modalPlantilla}
        onClose={() => setModalPlantilla(false)}
        title={
          plantillaSeleccionada
            ? `Configurar Plantilla: ${getNombreRol(plantillaSeleccionada.codigo)}`
            : 'Plantilla de rol'
        }
      >
        {plantillaSeleccionada && (
          <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
            <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 mb-4">
              <p className="text-xs text-blue-800 dark:text-blue-200">
                Los cambios en esta plantilla afectarán a los nuevos roles creados para clientes, 
                pero no modificarán automáticamente los roles ya asignados a empresas existentes.
              </p>
            </div>
            {categorias.map((categoria) => (
              categoria.permisos && categoria.permisos.length > 0 && (
                <div key={categoria.codigo} className="space-y-3">
                  <h4 className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2 mb-3">
                    {categoria.nombre}
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {categoria.permisos.map((permiso: any) => (
                      <label
                        key={permiso.id}
                        className={`group flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                          permisosPlantillaSeleccionados.includes(permiso.id)
                            ? 'bg-brand-50/50 dark:bg-brand-900/20 border-brand-200 dark:border-brand-800'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={permisosPlantillaSeleccionados.includes(permiso.id)}
                            onChange={() => togglePermisoPlantilla(permiso.id)}
                            className="w-4 h-4 text-brand-600 rounded border-slate-300 focus:ring-brand-500 transition-transform group-hover:scale-110"
                          />
                          <div>
                            <p className={`font-medium text-sm transition-colors ${
                              permisosPlantillaSeleccionados.includes(permiso.id)
                                ? 'text-brand-900 dark:text-brand-100'
                                : 'text-slate-900 dark:text-white'
                            }`}>
                              {permiso.nombre || permiso.codigo}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {permiso.codigo}
                            </p>
                          </div>
                        </div>
                        {permisosPlantillaSeleccionados.includes(permiso.id) && (
                          <CheckCircle2 size={16} className="text-brand-500" />
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
          <Button variant="outline" onClick={() => setModalPlantilla(false)}>
            Cancelar
          </Button>
          <Button onClick={guardarPermisosPlantilla} disabled={guardando}>
            {guardando ? (
              <><div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" /> Guardando...</>
            ) : (
              <><Save size={16} className="mr-1" /> Guardar Definición</>
            )}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default RolesPermisosPage;
