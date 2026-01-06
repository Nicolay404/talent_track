import React, { useState, useEffect } from 'react';
import { Shield, Users, Edit2, Save, ToggleLeft, ToggleRight } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';

interface Rol {
  id: number;
  nombre: string;
  descripcion: string;
  estado: string;
  permisos_asignados: Permiso[];
  usuarios_count: number;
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
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [categorias, setCategorias] = useState<{codigo: string; nombre: string}[]>([]);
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
      const [rolesData, permisosData, categoriasData] = await Promise.all([
        serviciosExtendidos.rolesPermisos.listarRoles(),
        serviciosExtendidos.rolesPermisos.listarPermisos(),
        serviciosExtendidos.rolesPermisos.obtenerCategoriasPermisos(),
      ]);
      setRoles(rolesData);
      setPermisos(permisosData);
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

  const toggleEstadoRol = async (rol: Rol) => {
    try {
      const nuevoEstado = rol.estado === 'activo' ? 'inactivo' : 'activo';
      await serviciosExtendidos.rolesPermisos.cambiarEstadoRol(rol.id, nuevoEstado);
      setRoles(roles.map(r => r.id === rol.id ? { ...r, estado: nuevoEstado } : r));
    } catch (error) {
      console.error('Error cambiando estado:', error);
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
      
      // Primero remover todos los permisos actuales
      const permisosActuales = rolSeleccionado.permisos_asignados.map(p => p.id);
      if (permisosActuales.length > 0) {
        await serviciosExtendidos.rolesPermisos.removerPermisosRol(rolSeleccionado.id, permisosActuales);
      }
      
      // Luego asignar los nuevos
      if (permisosSeleccionados.length > 0) {
        await serviciosExtendidos.rolesPermisos.asignarPermisosRol(rolSeleccionado.id, permisosSeleccionados);
      }
      
      setModalPermisos(false);
      cargarDatos();
    } catch (error) {
      console.error('Error guardando permisos:', error);
    } finally {
      setGuardando(false);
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

  const permisosPorCategoria = categorias.map(cat => ({
    ...cat,
    permisos: permisos.filter(p => p.categoria === cat.codigo)
  }));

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
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                      rol.estado === 'activo'
                        ? 'bg-green-100 text-green-600'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <Users size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {getNombreRol(rol.nombre)}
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

                <div className="flex items-center gap-2">
                  {/* Toggle Estado */}
                  <button
                    onClick={() => toggleEstadoRol(rol)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      rol.estado === 'activo'
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                    title={rol.estado === 'activo' ? 'Desactivar rol' : 'Activar rol'}
                  >
                    {rol.estado === 'activo' ? (
                      <>
                        <ToggleRight size={18} /> Activo
                      </>
                    ) : (
                      <>
                        <ToggleLeft size={18} /> Inactivo
                      </>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plantillasRoles.map((plantilla) => (
                <div
                  key={plantilla.id}
                  className="relative p-4 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/70 backdrop-blur shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        {getNombreRol(plantilla.codigo)}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {plantilla.descripcion || 'Rol estándar recomendado para clientes'}
                      </p>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                      {plantilla.permisos_count} permisos
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {Object.keys(
                      plantilla.permisos.reduce<Record<string, true>>((acc, p) => {
                        const modulo = getModuloFromCodigo(p.codigo);
                        acc[modulo] = true;
                        return acc;
                      }, {})
                    ).map((modulo) => (
                      <span
                        key={modulo}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {modulo}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex justify-end">
                    <Button size="sm" variant="outline" onClick={() => abrirModalPlantilla(plantilla)}>
                      <Edit2 size={14} className="mr-1" />
                      Configurar permisos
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
        <div className="space-y-6 max-h-[60vh] overflow-y-auto">
          {permisosPorCategoria.map((categoria) => (
            categoria.permisos.length > 0 && (
              <div key={categoria.codigo} className="space-y-2">
                <h4 className="font-semibold text-slate-900 dark:text-white border-b pb-2">
                  {categoria.nombre}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {categoria.permisos.map((permiso) => (
                    <label
                      key={permiso.id}
                      className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                        permisosSeleccionados.includes(permiso.id)
                          ? 'bg-brand-100 dark:bg-brand-900 border-2 border-brand-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-2 border-transparent hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={permisosSeleccionados.includes(permiso.id)}
                        onChange={() => togglePermiso(permiso.id)}
                        className="w-4 h-4 text-brand-600 rounded focus:ring-brand-500"
                      />
                      <div>
                        <p className="font-medium text-sm text-slate-900 dark:text-white">
                          {permiso.nombre || permiso.codigo}
                        </p>
                        {permiso.descripcion && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {permiso.descripcion}
                          </p>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )
          ))}
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalPermisos(false)}>
            Cancelar
          </Button>
          <Button onClick={guardarPermisos} disabled={guardando}>
            {guardando ? (
              <><div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" /> Guardando...</>
            ) : (
              <><Save size={16} className="mr-1" /> Guardar Permisos</>
            )}
          </Button>
        </div>
      </Modal>

      {/* Modal de plantilla de rol (sólo visual, aún sin persistencia) */}
      <Modal
        isOpen={modalPlantilla}
        onClose={() => setModalPlantilla(false)}
        title={
          plantillaSeleccionada
            ? `Plantilla: ${getNombreRol(plantillaSeleccionada.codigo)}`
            : 'Plantilla de rol'
        }
      >
        {plantillaSeleccionada && (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {Object.entries(permisosPlantillaPorModulo).map(([modulo, permisosModulo]) => (
              <div key={modulo} className="space-y-2">
                <h4 className="font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">
                  {modulo}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {permisosModulo.map((permiso) => (
                    <label
                      key={permiso.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                        permisosPlantillaSeleccionados.includes(permiso.id)
                          ? 'bg-brand-50/70 dark:bg-brand-900/40 border-brand-400/70 dark:border-brand-500/80'
                          : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-500'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">
                          {permiso.codigo}
                        </p>
                        {permiso.descripcion && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {permiso.descripcion}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePermisoPlantilla(permiso.id)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          permisosPlantillaSeleccionados.includes(permiso.id)
                            ? 'bg-brand-500'
                            : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            permisosPlantillaSeleccionados.includes(permiso.id)
                              ? 'translate-x-5'
                              : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
          <Button variant="outline" onClick={() => setModalPlantilla(false)}>
            Cerrar
          </Button>
          <Button variant="outline" disabled>
            Próximamente: Crear rol desde plantilla
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default RolesPermisosPage;
