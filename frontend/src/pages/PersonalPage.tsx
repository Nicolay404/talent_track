import React, { useState, useEffect } from 'react';
import { Plus, Search, Users, Shield, Edit2, Trash2 } from 'lucide-react';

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

interface Company {
  id: string;
  name: string;
  nombre_comercial?: string;
}

interface RoleItem {
  id: number;
  nombre: string;
  descripcion?: string;
}

const PersonalPage: React.FC = () => {
  const { usuario: usuarioActual } = useAuth();
  const [usuarios, establecerUsuarios] = useState<User[]>([]);
  const [empresas, establecerEmpresas] = useState<Company[]>([]);
  const [listaRoles, setListaRoles] = useState<RoleItem[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [error, establecerError] = useState<string>('');
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroRol, establecerFiltroRol] = useState<string>('todos');
  
  // Estados para modales
  const [modalFormulario, establecerModalFormulario] = useState(false);
  const [usuarioSeleccionado, establecerUsuarioSeleccionado] = useState<User | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    await Promise.all([cargarUsuarios(), cargarEmpresas(), cargarRoles()]);
  };

  // ✅ FUNCIÓN DE CARGA ROBUSTA (Debug incluido)
  const cargarUsuarios = async () => {
    try {
      establecerCargando(true);
      establecerError('');
      
      console.log('🔄 Iniciando carga de usuarios...');
      const datos = await serviciosAPI.usuarios.listarUsuarios();
      console.log('📦 Datos recibidos del servicio:', datos);
      
      // Aseguramos que sea un array
      const listaLimpia = Array.isArray(datos) ? datos : [];
      
      establecerUsuarios(listaLimpia);
      console.log('✅ Usuarios establecidos en estado:', listaLimpia.length);

    } catch (error: any) {
      console.error('❌ Error cargando usuarios:', error);
      establecerError('No se pudieron cargar los usuarios.');
      establecerUsuarios([]);
    } finally {
      establecerCargando(false);
    }
  };

  const cargarEmpresas = async () => {
    try {
      const datos = await serviciosAPI.empresas.listarEmpresas();
      establecerEmpresas(Array.isArray(datos) ? datos : []);
    } catch (error) {
      console.error(error);
    }
  };

  const cargarRoles = async () => {
    try {
      const datos = await serviciosAPI.usuarios.listarRoles();
      setListaRoles(Array.isArray(datos) ? datos : []);
    } catch (error) {
      console.error(error);
    }
  };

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

  // --- FILTROS ---
  const usuariosFiltrados = usuarios.filter((usuario) => {
    const termino = busqueda.toLowerCase();
    const coincideBusqueda =
      (usuario.full_name || '').toLowerCase().includes(termino) ||
      (usuario.email || '').toLowerCase().includes(termino) ||
      (usuario.username || '').toLowerCase().includes(termino);

    const coincideRol =
      filtroRol === 'todos' ||
      (usuario.roles && usuario.roles.some((rol: any) => rol.nombre === filtroRol));

    return coincideBusqueda && coincideRol;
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

      {/* Barra de Búsqueda */}
      <Card className="p-4">
        <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              placeholder="Buscar por nombre, email..."
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
        </div>
      </Card>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Usuario</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Roles</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {usuariosFiltrados.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900 dark:text-white">{u.full_name || u.username}</div>
                    <div className="text-xs text-slate-500">{u.username}</div>
                  </td>
                  <td className="px-6 py-4 text-sm">{u.email}</td>
                  <td className="px-6 py-4">
                    {u.roles?.map((r: any) => (
                        <span key={r.id} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full mr-1">
                            {r.nombre}
                        </span>
                    ))}
                  </td>
                  <td className="px-6 py-4 text-right flex justify-end gap-2">
                     <button onClick={() => abrirFormularioEditar(u)} className="text-blue-500"><Edit2 className="w-5 h-5"/></button>
                     <button onClick={() => eliminarUsuario(u)} className="text-red-500"><Trash2 className="w-5 h-5"/></button>
                  </td>
                </tr>
              ))}
              {usuariosFiltrados.length === 0 && (
                <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500">No se encontraron usuarios</td>
                </tr>
              )}
            </tbody>
        </table>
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
                        {roles.map((r: any) => <option key={r.id} value={r.nombre}>{r.nombre}</option>)}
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