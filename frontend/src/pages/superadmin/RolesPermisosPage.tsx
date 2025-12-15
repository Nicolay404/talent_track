import React, { useState, useEffect } from 'react';
import { Shield, Users, Check, X, Edit2, Save, Plus, ToggleLeft, ToggleRight } from 'lucide-react';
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

const RolesPermisosPage: React.FC = () => {
  const [roles, setRoles] = useState<Rol[]>([]);
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [categorias, setCategorias] = useState<{codigo: string; nombre: string}[]>([]);
  const [cargando, setCargando] = useState(true);
  const [rolSeleccionado, setRolSeleccionado] = useState<Rol | null>(null);
  const [modalPermisos, setModalPermisos] = useState(false);
  const [permisosSeleccionados, setPermisosSeleccionados] = useState<number[]>([]);
  const [guardando, setGuardando] = useState(false);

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

      {/* Lista de Roles */}
      <Card title="Roles del Sistema">
        <div className="space-y-4">
          {roles.map((rol) => (
            <div 
              key={rol.id}
              className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                  rol.estado === 'activo' ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-500'
                }`}>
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
                    <><ToggleRight size={18} /> Activo</>
                  ) : (
                    <><ToggleLeft size={18} /> Inactivo</>
                  )}
                </button>
                
                {/* Editar Permisos */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => abrirModalPermisos(rol)}
                >
                  <Edit2 size={16} className="mr-1" />
                  Permisos
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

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
    </div>
  );
};

export default RolesPermisosPage;
