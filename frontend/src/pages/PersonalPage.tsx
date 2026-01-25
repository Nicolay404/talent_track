import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Users, Shield, Edit2, Trash2, Filter } from 'lucide-react';

// ----------------------------------------------------------------------
// ✅ RUTAS CORREGIDAS PARA: src/pages/PersonalPage.tsx
// ----------------------------------------------------------------------
import Card from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
// Importamos el servicio centralizado (solo subimos un nivel)
import { serviciosAPI } from '../services/serviciosAPI'; 
import { serviciosExtendidos } from '../services/serviciosExtendidos';
import { User } from '../types';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS, mapBackendRole, UserRole } from '../constants/roles';

interface Company {
  id: string;
  name: string;
  razon_social?: string;
  nombre_comercial?: string;
}

interface RoleItem {
  id: number;
  nombre: string;
  descripcion?: string;
}

const PersonalPage: React.FC = () => {
  const { usuario: usuarioActual } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [usuarios, establecerUsuarios] = useState<User[]>([]);
  const [empresas, establecerEmpresas] = useState<Company[]>([]);
  const [listaRoles, setListaRoles] = useState<RoleItem[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [error, establecerError] = useState<string>('');
  
  // Filtros extraídos de la URL para persistencia y compartir búsqueda
  const busqueda = searchParams.get('q') || '';
  const filtroRol = searchParams.get('rol') || 'todos';
  const filtroEmpresa = searchParams.get('empresa') || 'todas';
  
  // Estados para modales
  const [modalFormulario, establecerModalFormulario] = useState(false);
  const [usuarioSeleccionado, establecerUsuarioSeleccionado] = useState<User | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  // Manejadores de cambios en filtros (actualizan la URL)
  const actualizarFiltro = (nombre: string, valor: string) => {
    const nuevosParams = new URLSearchParams(searchParams);
    if (valor && valor !== 'todos' && valor !== 'todas') {
      nuevosParams.set(nombre, valor);
    } else {
      nuevosParams.delete(nombre);
    }
    setSearchParams(nuevosParams);
  };

  const cargarUsuarios = useCallback(async () => {
    try {
      establecerCargando(true);
      establecerError('');
      
      const params: any = {};
      if (filtroEmpresa !== 'todas') params.empresaId = filtroEmpresa;
      
      // Si hay un filtro de rol, buscamos su ID
      if (filtroRol !== 'todos' && listaRoles.length > 0) {
        const rolEncontrado = listaRoles.find(r => r.nombre === filtroRol);
        if (rolEncontrado) params.roleId = rolEncontrado.id;
      }
      
      const datos = await serviciosAPI.usuarios.listarUsuarios(params);
      establecerUsuarios(Array.isArray(datos) ? datos : []);

    } catch (error: any) {
      establecerError('No se pudieron cargar los usuarios.');
      establecerUsuarios([]);
    } finally {
      establecerCargando(false);
    }
  }, [filtroEmpresa, filtroRol, listaRoles]);

  const cargarEmpresas = useCallback(async () => {
    try {
      const datos = await serviciosAPI.empresas.listarEmpresas();
      establecerEmpresas(Array.isArray(datos) ? datos : []);
    } catch (error) {
      console.error("Error cargando empresas:", error);
    }
  }, []);

  const cargarRoles = useCallback(async () => {
    try {
      const datos = await serviciosAPI.usuarios.listarRoles();
      setListaRoles(Array.isArray(datos) ? datos : []);
    } catch (error) {
      console.error("Error cargando roles:", error);
    }
  }, []);

  // Carga inicial de catálogos
  useEffect(() => {
    cargarEmpresas();
    cargarRoles();
  }, [cargarEmpresas, cargarRoles]);

  // Recarga de usuarios cuando cambian los filtros de la URL o se cargan los roles
  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  // --- LÓGICA DE FORMULARIO ---
  const abrirFormularioCrear = () => {
    establecerUsuarioSeleccionado(null);
    establecerModoEdicion(false);
    establecerModalFormulario(true);
  };

  const abrirFormularioEditar = (usuario: User) => {
    establecerUsuarioSeleccionado(usuario);
    establecerModoEdicion(true);
    establecerModalFormulario(true);
  };

  const guardarUsuario = async (datos: any) => {
    try {
      if (modoEdicion && usuarioSeleccionado) {
        await serviciosAPI.usuarios.actualizarUsuario(usuarioSeleccionado.id, datos);
      } else {
        await serviciosAPI.usuarios.crearUsuario(datos);
      }
      await cargarUsuarios(); // Recargar la tabla
      establecerModalFormulario(false);
    } catch (error: any) {
      alert('Error al guardar: ' + (error.response?.data?.detail || error.message));
    }
  };

  const eliminarUsuario = async (usuario: User) => {
    if (!confirm(`¿Eliminar usuario ${usuario.email}?`)) return;
    try {
      await serviciosAPI.usuarios.eliminarUsuario(usuario.id);
      await cargarUsuarios();
    } catch (error) {
      alert('Error al eliminar');
    }
  };

  // --- FILTROS (Búsqueda en cliente sobre resultados ya filtrados por empresa/rol en servidor) ---
  const usuariosFiltrados = usuarios.filter((usuario) => {
    const termino = busqueda.toLowerCase();
    return (
      (usuario.full_name || '').toLowerCase().includes(termino) ||
      (usuario.email || '').toLowerCase().includes(termino) ||
      (usuario.username || '').toLowerCase().includes(termino) ||
      (usuario.empresa_nombre || '').toLowerCase().includes(termino)
    );
  });

  // --- RENDERIZADO ---
  if (cargando) return <div className="p-8 text-center">Cargando usuarios...</div>;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Gestión Global de Usuarios</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Total registrados: {usuarios.length}</p>
        </div>
        <Button onClick={abrirFormularioCrear}>
          <Plus className="w-5 h-5 mr-2" /> Nuevo Usuario
        </Button>
      </div>

      {/* Filtros Avanzados */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
                placeholder="Buscar por nombre, email..."
                value={busqueda}
                onChange={(e) => actualizarFiltro('q', e.target.value)}
              />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500"
              value={filtroEmpresa}
              onChange={(e) => actualizarFiltro('empresa', e.target.value)}
            >
              <option value="todas">Todas las Empresas</option>
              {empresas.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.nombre_comercial || emp.razon_social || emp.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-400" />
            <select
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-500"
              value={filtroRol}
              onChange={(e) => actualizarFiltro('rol', e.target.value)}
            >
              <option value="todos">Todos los Roles</option>
              {listaRoles.map(rol => {
                const userRole = mapBackendRole(rol.nombre);
                const label = userRole ? ROLE_LABELS[userRole] : rol.nombre;
                return (
                  <option key={rol.id} value={rol.nombre}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </Card>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Usuario</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Empresa</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Roles</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {usuariosFiltrados.length > 0 ? (
                usuariosFiltrados.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          {u.avatar ? (
                            <img className="h-10 w-10 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700" src={u.avatar} alt="" />
                          ) : (
                            <div className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center border border-slate-200 dark:border-slate-700">
                              <span className="text-xs font-semibold text-slate-500 uppercase">
                                {(u.full_name || u.username || 'U').charAt(0)}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="ml-4 min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white truncate max-w-[180px]" title={u.full_name || u.username}>
                            {u.full_name || u.username}
                          </div>
                          {u.username && (
                            <div className="text-xs text-slate-500 truncate max-w-[180px]">@{u.username}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">{u.email}</td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                        {u.empresa_nombre || 'Sin Empresa'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {u.roles && u.roles.length > 0 ? (
                          u.roles.map((r: any) => {
                            const userRole = mapBackendRole(r.nombre);
                            const label = userRole ? ROLE_LABELS[userRole] : r.nombre;
                            let colorClass = 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
                            
                            // Colores específicos por rol para mejor identificación
                            if (userRole === UserRole.SUPER_ADMIN) colorClass = 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
                            if (userRole === UserRole.HR_ADMIN) colorClass = 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
                            if (userRole === UserRole.MANAGER) colorClass = 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';

                            return (
                              <span key={r.id} className={`px-2 py-0.5 ${colorClass} text-[10px] font-semibold rounded-full uppercase`}>
                                  {label}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-xs text-slate-400">Sin rol</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right flex justify-end gap-3">
                       <button 
                        onClick={() => abrirFormularioEditar(u)} 
                        className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                        title="Editar Usuario"
                       >
                         <Edit2 className="w-4 h-4"/>
                       </button>
                       <button 
                        onClick={() => eliminarUsuario(u)} 
                        className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Eliminar Usuario"
                       >
                         <Trash2 className="w-4 h-4"/>
                       </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                    No se encontraron usuarios con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal */}
      <Modal isOpen={modalFormulario} onClose={() => establecerModalFormulario(false)} title={modoEdicion ? "Editar" : "Crear"} size="lg">
         <FormularioUsuario 
            usuario={usuarioSeleccionado} 
            empresas={empresas} 
            roles={listaRoles} 
            modoEdicion={modoEdicion} 
            alGuardar={guardarUsuario} 
            alCancelar={() => establecerModalFormulario(false)} 
         />
      </Modal>
    </div>
  );
};

// --- COMPONENTE INTERNO DEL FORMULARIO ---
const FormularioUsuario: React.FC<any> = ({ usuario, roles, modoEdicion, alGuardar, alCancelar }) => {
    const [form, setForm] = useState({
        email: usuario?.email || '',
        username: usuario?.username || '',
        password: '',
        first_name: usuario?.first_name || '',
        last_name: usuario?.last_name || '',
        rol: usuario?.roles?.[0]?.nombre || 'empleado'
    });

    const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // TRUCO: Ponemos ': any' aquí para que TypeScript nos deje borrar la propiedad
    const data: any = { ...form };
    
    // Si la contraseña está vacía, la eliminamos del objeto para no enviarla
    if (!data.password) {
        delete data.password;
    }
    
    alGuardar(data);
  };

    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm">Email</label><Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} required disabled={modoEdicion}/></div>
                <div><label className="text-sm">Usuario</label><Input value={form.username} onChange={e => setForm({...form, username: e.target.value})} required/></div>
                <div><label className="text-sm">Nombre</label><Input value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})} required/></div>
                <div><label className="text-sm">Apellido</label><Input value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})} required/></div>
                <div><label className="text-sm">Contraseña</label><Input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder={modoEdicion ? "Opcional" : "Requerida"} required={!modoEdicion}/></div>
                <div>
                    <label className="text-sm">Rol</label>
                    <select className="w-full p-2 border rounded bg-slate-50 dark:bg-slate-800" value={form.rol} onChange={e => setForm({...form, rol: e.target.value})}>
                        {roles.map((r: any) => {
                            const userRole = mapBackendRole(r.nombre);
                            const label = userRole ? ROLE_LABELS[userRole] : r.nombre;
                            return <option key={r.id} value={r.nombre}>{label}</option>
                        })}
                    </select>
                </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" type="button" onClick={alCancelar}>Cancelar</Button>
                <Button type="submit">Guardar</Button>
            </div>
        </form>
    );
};

export default PersonalPage;