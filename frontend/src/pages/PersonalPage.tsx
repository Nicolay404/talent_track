import React, { useState, useEffect } from 'react';
import { Plus, Search, Users, Mail, Shield, UserCog, Edit2, Trash2, Eye, Filter, ToggleLeft, ToggleRight } from 'lucide-react';
import Card from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { serviciosAPI } from '../services/serviciosAPI';
import { serviciosExtendidos } from '../services/serviciosExtendidos';
import { User } from '../types';
import { useAuth } from '../hooks/useAuth';

interface Company {
  id: string;
  name: string;
}

const PersonalPage: React.FC = () => {
  const { usuario: usuarioActual } = useAuth();
  const [usuarios, establecerUsuarios] = useState<User[]>([]);
  const [empresas, establecerEmpresas] = useState<Company[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroRol, establecerFiltroRol] = useState<string>('todos');
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalFormulario, establecerModalFormulario] = useState(false);
  const [usuarioSeleccionado, establecerUsuarioSeleccionado] = useState<User | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    await Promise.all([cargarUsuarios(), cargarEmpresas()]);
  };

  const cargarUsuarios = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.usuarios.listarUsuarios();
      establecerUsuarios(datos);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const cargarEmpresas = async () => {
    try {
      const datos = await serviciosAPI.empresas.listarEmpresas();
      establecerEmpresas(datos);
    } catch (error) {
      console.error('Error al cargar empresas:', error);
    }
  };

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
      await cargarUsuarios();
      establecerModalFormulario(false);
      establecerUsuarioSeleccionado(null);
      establecerModoEdicion(false);
    } catch (error: any) {
      console.error('Error al guardar usuario:', error);
      throw error;
    }
  };

  const eliminarUsuario = async (usuario: User) => {
    if (!confirm(`¿Estás seguro de eliminar a ${usuario.full_name || usuario.email}?`)) {
      return;
    }

    try {
      await serviciosAPI.usuarios.eliminarUsuario(usuario.id);
      await cargarUsuarios();
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      alert('Error al eliminar el usuario');
    }
  };

  const cambiarEstadoUsuario = async (usuario: User) => {
    const nuevoEstado = usuario.estado === 'activo' ? 'bloqueado' : 'activo';
    const accion = nuevoEstado === 'bloqueado' ? 'bloquear' : 'activar';
    
    if (!confirm(`¿Estás seguro de ${accion} al usuario ${usuario.full_name || usuario.email}?`)) {
      return;
    }

    try {
      await serviciosExtendidos.usuariosExtendido.cambiarEstadoUsuario(usuario.id, nuevoEstado);
      // Actualizar localmente
      establecerUsuarios(usuarios.map(u => 
        u.id === usuario.id ? { ...u, estado: nuevoEstado } : u
      ));
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      alert('Error al cambiar el estado del usuario');
    }
  };

  const usuariosFiltrados = usuarios.filter((usuario) => {
    const coincideBusqueda =
      (usuario.full_name || '').toLowerCase().includes(busqueda.toLowerCase()) ||
      (usuario.email || '').toLowerCase().includes(busqueda.toLowerCase()) ||
      (usuario.username || '').toLowerCase().includes(busqueda.toLowerCase());

    const coincideRol =
      filtroRol === 'todos' ||
      (usuario.roles && usuario.roles.some((rol: any) => rol.nombre === filtroRol));

    return coincideBusqueda && coincideRol;
  });

  const estadisticas = {
    total: usuarios.length,
    admins: usuarios.filter(u => u.roles && u.roles.some((r: any) => r.nombre === 'admin_rrhh')).length,
    auditores: usuarios.filter(u => u.roles && u.roles.some((r: any) => r.nombre === 'auditor')).length,
    empleados: usuarios.filter(u => u.roles && u.roles.some((r: any) => r.nombre === 'empleado')).length,
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Personal</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Gestión de usuarios del sistema
          </p>
        </div>
        <Button onClick={abrirFormularioCrear}>
          <Plus className="w-5 h-5 mr-2" />
          Agregar Usuario
        </Button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 bg-gradient-to-br from-brand-500 to-brand-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-50 text-sm">Total Usuarios</p>
              <p className="text-white text-3xl font-bold mt-2">{estadisticas.total}</p>
            </div>
            <Users className="w-12 h-12 text-brand-100" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 dark:text-slate-400 text-sm">Admins RRHH</p>
              <p className="text-slate-900 dark:text-white text-3xl font-bold mt-2">
                {estadisticas.admins}
              </p>
            </div>
            <Shield className="w-12 h-12 text-blue-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 dark:text-slate-400 text-sm">Auditores</p>
              <p className="text-slate-900 dark:text-white text-3xl font-bold mt-2">
                {estadisticas.auditores}
              </p>
            </div>
            <UserCog className="w-12 h-12 text-purple-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 dark:text-slate-400 text-sm">Empleados</p>
              <p className="text-slate-900 dark:text-white text-3xl font-bold mt-2">
                {estadisticas.empleados}
              </p>
            </div>
            <Users className="w-12 h-12 text-green-500" />
          </div>
        </Card>
      </div>

      {/* Filtros y Búsqueda */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar por nombre, email o usuario..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-400" />
            <select
              className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={filtroRol}
              onChange={(e) => establecerFiltroRol(e.target.value)}
            >
              <option value="todos">Todos los roles</option>
              <option value="empleado">Empleados</option>
              <option value="admin_rrhh">Admins RRHH</option>
              <option value="manager">Managers</option>
              <option value="auditor">Auditores</option>
              <option value="superadmin">Super Admins</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Lista de Usuarios */}
      {usuariosFiltrados.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Usuario
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Roles
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {usuariosFiltrados.map((usuario) => (
                  <tr
                    key={usuario.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {usuario.avatar ? (
                          <img
                            src={usuario.avatar}
                            alt={usuario.full_name}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/20 flex items-center justify-center">
                            <span className="text-brand-600 dark:text-brand-400 font-semibold">
                              {(usuario.full_name || usuario.username || usuario.email)[0].toUpperCase()}
                            </span>
                          </div>
                        )}
                        <div className="ml-4">
                          <div className="text-sm font-medium text-slate-900 dark:text-white">
                            {usuario.full_name || usuario.username}
                          </div>
                          <div className="text-sm text-slate-500 dark:text-slate-400">
                            {usuario.username}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-slate-900 dark:text-white">
                        <Mail className="w-4 h-4 mr-2 text-slate-400" />
                        {usuario.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-2">
                        {usuario.roles && usuario.roles.length > 0 ? (
                          usuario.roles.map((rol: any, idx: number) => (
                            <span
                              key={idx}
                              className="px-2 py-1 rounded-full text-xs font-medium bg-brand-100 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400"
                            >
                              {rol.nombre}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm text-slate-500 dark:text-slate-400">Sin rol</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => cambiarEstadoUsuario(usuario)}
                        className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                          usuario.estado === 'activo'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400 hover:bg-green-200'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400 hover:bg-red-200'
                        }`}
                        title={usuario.estado === 'activo' ? 'Clic para bloquear' : 'Clic para activar'}
                      >
                        {usuario.estado === 'activo' ? (
                          <><ToggleRight className="w-4 h-4" /> Activo</>
                        ) : (
                          <><ToggleLeft className="w-4 h-4" /> Bloqueado</>
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => {
                            establecerUsuarioSeleccionado(usuario);
                            establecerModalAbierto(true);
                          }}
                          className="text-brand-600 hover:text-brand-900 dark:text-brand-400 dark:hover:text-brand-300"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => abrirFormularioEditar(usuario)}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          <Edit2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => eliminarUsuario(usuario)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="p-12">
          <div className="text-center">
            <Users className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              No se encontraron usuarios
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              {busqueda || filtroRol !== 'todos'
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Comienza agregando un nuevo usuario'}
            </p>
          </div>
        </Card>
      )}

      {/* Modal Ver Detalles */}
      <Modal
        isOpen={modalAbierto}
        onClose={() => {
          establecerModalAbierto(false);
          establecerUsuarioSeleccionado(null);
        }}
        title="Detalles del Usuario"
        size="lg"
      >
        {usuarioSeleccionado && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
              {usuarioSeleccionado.avatar ? (
                <img
                  src={usuarioSeleccionado.avatar}
                  alt={usuarioSeleccionado.full_name}
                  className="w-16 h-16 rounded-full object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/20 flex items-center justify-center">
                  <span className="text-brand-600 dark:text-brand-400 font-semibold text-2xl">
                    {(usuarioSeleccionado.full_name || usuarioSeleccionado.username || usuarioSeleccionado.email)[0].toUpperCase()}
                  </span>
                </div>
              )}
              <div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                  {usuarioSeleccionado.full_name || usuarioSeleccionado.username}
                </h3>
                <p className="text-slate-600 dark:text-slate-400">{usuarioSeleccionado.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Usuario</p>
                <p className="font-medium text-slate-900 dark:text-white">
                  {usuarioSeleccionado.username || 'No especificado'}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Estado</p>
                <p className="font-medium text-slate-900 dark:text-white">
                  {usuarioSeleccionado.estado || 'activo'}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Roles</p>
                <div className="flex gap-2 mt-1">
                  {usuarioSeleccionado.roles?.map((rol: any, idx: number) => (
                    <span
                      key={idx}
                      className="px-2 py-1 rounded-full text-xs font-medium bg-brand-100 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400"
                    >
                      {rol.nombre}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Fecha de Creación</p>
                <p className="font-medium text-slate-900 dark:text-white">
                  {usuarioSeleccionado.creado_el
                    ? new Date(usuarioSeleccionado.creado_el).toLocaleDateString()
                    : 'No especificado'}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Crear/Editar Usuario */}
      <Modal
        isOpen={modalFormulario}
        onClose={() => {
          establecerModalFormulario(false);
          establecerUsuarioSeleccionado(null);
          establecerModoEdicion(false);
        }}
        title={modoEdicion ? 'Editar Usuario' : 'Agregar Nuevo Usuario'}
        size="xl"
      >
        <FormularioUsuario
          usuario={usuarioSeleccionado}
          empresas={empresas}
          modoEdicion={modoEdicion}
          alGuardar={guardarUsuario}
          alCancelar={() => {
            establecerModalFormulario(false);
            establecerUsuarioSeleccionado(null);
            establecerModoEdicion(false);
          }}
        />
      </Modal>
    </div>
  );
};

interface PropiedadesFormulario {
  usuario: User | null;
  empresas: Company[];
  modoEdicion: boolean;
  alGuardar: (datos: any) => Promise<void>;
  alCancelar: () => void;
}

const FormularioUsuario: React.FC<PropiedadesFormulario> = ({ 
  usuario, 
  empresas, 
  modoEdicion, 
  alGuardar, 
  alCancelar 
}) => {
  const [formulario, establecerFormulario] = useState({
    email: usuario?.email || '',
    username: usuario?.username || '',
    password: '',
    empresa: usuario?.empresa || '',
    rol: usuario?.roles?.[0]?.nombre || 'empleado',
    first_name: usuario?.first_name || '',
    last_name: usuario?.last_name || '',
    telefono: usuario?.telefono || '',
    direccion: usuario?.direccion || '',
    estado: usuario?.estado || 'activo',
  });

  const [error, establecerError] = useState('');
  const [enviando, establecerEnviando] = useState(false);

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault();
    establecerError('');

    // Validaciones
    if (!formulario.email) {
      establecerError('El email es requerido');
      return;
    }

    if (!modoEdicion && !formulario.password) {
      establecerError('La contraseña es requerida para nuevos usuarios');
      return;
    }

    if (formulario.password && formulario.password.length < 8) {
      establecerError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    try {
      establecerEnviando(true);
      const datosEnviar: any = {
        email: formulario.email,
        username: formulario.username || formulario.email.split('@')[0],
        empresa: formulario.empresa || null,
        estado: formulario.estado,
        rol: formulario.rol,
        first_name: formulario.first_name,
        last_name: formulario.last_name,
        telefono: formulario.telefono,
        direccion: formulario.direccion,
      };

      if (formulario.password) {
        datosEnviar.password = formulario.password;
      }

      await alGuardar(datosEnviar);
    } catch (error: any) {
      console.error('Error al guardar:', error);
      establecerError(error.response?.data?.message || 'Error al guardar el usuario');
    } finally {
      establecerEnviando(false);
    }
  };

  return (
    <form onSubmit={manejarEnvio} className="space-y-6">
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Sección 1: Información de Cuenta */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">
          Información de Cuenta
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Input
              label="Email *"
              type="email"
              value={formulario.email}
              onChange={(e) => establecerFormulario({ ...formulario, email: e.target.value })}
              required
              disabled={modoEdicion}
            />
          </div>

          <Input
            label="Usuario"
            value={formulario.username}
            onChange={(e) => establecerFormulario({ ...formulario, username: e.target.value })}
            placeholder="Se generará automáticamente del email"
          />

          <Input
            label={modoEdicion ? "Nueva Contraseña (opcional)" : "Contraseña *"}
            type="password"
            value={formulario.password}
            onChange={(e) => establecerFormulario({ ...formulario, password: e.target.value })}
            required={!modoEdicion}
            placeholder={modoEdicion ? "Dejar en blanco para mantener actual" : "Mínimo 8 caracteres"}
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Estado
            </label>
            <select
              value={formulario.estado}
              onChange={(e) => establecerFormulario({ ...formulario, estado: e.target.value })}
              className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
              <option value="suspendido">Suspendido</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sección 2: Asignación de Empresa y Rol */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">
          Empresa y Rol
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Empresa
            </label>
            <select
              value={formulario.empresa}
              onChange={(e) => establecerFormulario({ ...formulario, empresa: e.target.value })}
              className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Sin empresa</option>
              {empresas.map((empresa) => (
                <option key={empresa.id} value={empresa.id}>
                  {empresa.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Rol
            </label>
            <select
              value={formulario.rol}
              onChange={(e) => establecerFormulario({ ...formulario, rol: e.target.value })}
              className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="empleado">Empleado</option>
              <option value="admin_rrhh">Admin RRHH</option>
              <option value="manager">Manager</option>
              <option value="auditor">Auditor</option>
              <option value="superadmin">Super Admin</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sección 3: Información Personal */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">
          Información Personal
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Nombres"
            value={formulario.first_name}
            onChange={(e) => establecerFormulario({ ...formulario, first_name: e.target.value })}
          />

          <Input
            label="Apellidos"
            value={formulario.last_name}
            onChange={(e) => establecerFormulario({ ...formulario, last_name: e.target.value })}
          />

          <Input
            label="Teléfono"
            value={formulario.telefono}
            onChange={(e) => establecerFormulario({ ...formulario, telefono: e.target.value })}
          />

          <Input
            label="Dirección"
            value={formulario.direccion}
            onChange={(e) => establecerFormulario({ ...formulario, direccion: e.target.value })}
          />
        </div>
      </div>

      {/* Botones de Acción */}
      <div className="flex gap-4 justify-end pt-4 border-t border-slate-200 dark:border-slate-700">
        <Button
          type="button"
          variant="outline"
          onClick={alCancelar}
          disabled={enviando}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={enviando}>
          {enviando ? 'Guardando...' : modoEdicion ? 'Actualizar Usuario' : 'Crear Usuario'}
        </Button>
      </div>
    </form>
  );
};

export default PersonalPage;
