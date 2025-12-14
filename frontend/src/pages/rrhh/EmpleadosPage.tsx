import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Mail, Phone, Building2, Filter, Download, UserPlus } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { serviciosAPI } from '../../services/serviciosAPI';
import { User } from '../../types';

const EmpleadosPage: React.FC = () => {
  const [empleados, establecerEmpleados] = useState<User[]>([]);
  const [empleadosFiltrados, establecerEmpleadosFiltrados] = useState<User[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroActivo, establecerFiltroActivo] = useState<'todos' | 'activos' | 'inactivos'>('activos');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalEliminar, establecerModalEliminar] = useState(false);
  const [empleadoSeleccionado, establecerEmpleadoSeleccionado] = useState<User | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  // Estados del formulario
  const [formulario, establecerFormulario] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    telefono: '',
    direccion: '',
    fecha_nacimiento: '',
    fecha_contratacion: '',
    salario: '',
    is_active: true,
  });

  useEffect(() => {
    cargarEmpleados();
  }, []);

  useEffect(() => {
    filtrarEmpleados();
  }, [empleados, busqueda, filtroActivo]);

  const cargarEmpleados = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.usuarios.listarUsuarios();
      establecerEmpleados(datos);
    } catch (error) {
      console.error('Error al cargar empleados:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const filtrarEmpleados = () => {
    let resultado = empleados;

    // Filtrar por búsqueda
    if (busqueda) {
      const terminoBusqueda = busqueda.toLowerCase();
      resultado = resultado.filter(
        (emp) =>
          emp.username?.toLowerCase().includes(terminoBusqueda) ||
          emp.email?.toLowerCase().includes(terminoBusqueda) ||
          emp.first_name?.toLowerCase().includes(terminoBusqueda) ||
          emp.last_name?.toLowerCase().includes(terminoBusqueda)
      );
    }

    // Filtrar por estado
    if (filtroActivo === 'activos') {
      resultado = resultado.filter((emp) => emp.is_active);
    } else if (filtroActivo === 'inactivos') {
      resultado = resultado.filter((emp) => !emp.is_active);
    }

    establecerEmpleadosFiltrados(resultado);
  };

  const abrirModalNuevo = () => {
    establecerModoEdicion(false);
    establecerEmpleadoSeleccionado(null);
    establecerFormulario({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      telefono: '',
      direccion: '',
      fecha_nacimiento: '',
      fecha_contratacion: '',
      salario: '',
      is_active: true,
    });
    establecerModalAbierto(true);
  };

  const abrirModalEditar = (empleado: User) => {
    establecerModoEdicion(true);
    establecerEmpleadoSeleccionado(empleado);
    establecerFormulario({
      username: empleado.username || '',
      email: empleado.email || '',
      first_name: empleado.first_name || '',
      last_name: empleado.last_name || '',
      telefono: empleado.telefono || '',
      direccion: empleado.direccion || '',
      fecha_nacimiento: empleado.fecha_nacimiento || '',
      fecha_contratacion: empleado.fecha_contratacion || '',
      salario: empleado.salario?.toString() || '',
      is_active: empleado.is_active ?? true,
    });
    establecerModalAbierto(true);
  };

  const abrirModalEliminar = (empleado: User) => {
    establecerEmpleadoSeleccionado(empleado);
    establecerModalEliminar(true);
  };

  const manejarCambioFormulario = (campo: string, valor: any) => {
    establecerFormulario((prev) => ({ ...prev, [campo]: valor }));
  };

  const guardarEmpleado = async () => {
    try {
      const datosEmpleado: any = {
        ...formulario,
        salario: formulario.salario ? parseFloat(formulario.salario) : null,
      };

      if (modoEdicion && empleadoSeleccionado) {
        await serviciosAPI.usuarios.actualizarUsuario(empleadoSeleccionado.id, datosEmpleado);
      } else {
        await serviciosAPI.usuarios.crearUsuario(datosEmpleado);
      }

      establecerModalAbierto(false);
      cargarEmpleados();
    } catch (error) {
      console.error('Error al guardar empleado:', error);
      alert('Error al guardar el empleado. Por favor, intente nuevamente.');
    }
  };

  const eliminarEmpleado = async () => {
    if (!empleadoSeleccionado) return;

    try {
      await serviciosAPI.usuarios.eliminarUsuario(empleadoSeleccionado.id);
      establecerModalEliminar(false);
      cargarEmpleados();
    } catch (error) {
      console.error('Error al eliminar empleado:', error);
      alert('Error al eliminar el empleado. Por favor, intente nuevamente.');
    }
  };

  const exportarEmpleados = () => {
    // Crear CSV con los datos de empleados
    const encabezados = ['Usuario', 'Email', 'Nombre', 'Apellido', 'Teléfono', 'Estado'];
    const filas = empleadosFiltrados.map((emp) => [
      emp.username,
      emp.email,
      emp.first_name,
      emp.last_name,
      emp.telefono || '',
      emp.is_active ? 'Activo' : 'Inactivo',
    ]);

    const csv = [encabezados, ...filas].map((fila) => fila.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `empleados_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando empleados...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Gestión de Empleados</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {empleadosFiltrados.length} de {empleados.length} empleados
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={exportarEmpleados}>
            <Download size={16} /> Exportar
          </Button>
          <Button size="sm" className="gap-2" onClick={abrirModalNuevo}>
            <Plus size={16} /> Nuevo Empleado
          </Button>
        </div>
      </div>

      {/* Estadísticas Rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total Empleados</p>
              <h3 className="text-3xl font-bold">{empleados.length}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <UserPlus size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Activos</p>
              <h3 className="text-3xl font-bold">{empleados.filter((e) => e.is_active).length}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <UserPlus size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm mb-1">Inactivos</p>
              <h3 className="text-3xl font-bold">{empleados.filter((e) => !e.is_active).length}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <UserPlus size={24} />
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
              placeholder="Buscar por nombre, email o usuario..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={filtroActivo === 'todos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('todos')}
            >
              Todos
            </Button>
            <Button
              variant={filtroActivo === 'activos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('activos')}
            >
              Activos
            </Button>
            <Button
              variant={filtroActivo === 'inactivos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('inactivos')}
            >
              Inactivos
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabla de empleados */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Empleado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Contacto
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Rol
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
              {empleadosFiltrados.map((empleado) => (
                <tr
                  key={empleado.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
                          <span className="text-brand-600 dark:text-brand-400 font-medium text-sm">
                            {empleado.first_name?.charAt(0) || empleado.username?.charAt(0) || 'U'}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          {empleado.first_name} {empleado.last_name}
                        </div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">@{empleado.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-sm text-slate-900 dark:text-white">
                        <Mail size={14} className="text-slate-400" />
                        {empleado.email}
                      </div>
                      {empleado.telefono && (
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                          <Phone size={14} className="text-slate-400" />
                          {empleado.telefono}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                    {empleado.roles && empleado.roles.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {empleado.roles.map((rol) => (
                          <span
                            key={rol.id}
                            className="px-2 py-1 text-xs rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400"
                          >
                            {rol.nombre}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400">Sin rol asignado</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        empleado.is_active
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}
                    >
                      {empleado.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-600 hover:text-blue-700"
                        onClick={() => abrirModalEditar(empleado)}
                      >
                        <Edit size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => abrirModalEliminar(empleado)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {empleadosFiltrados.length === 0 && (
            <div className="text-center py-12">
              <p className="text-slate-400">No se encontraron empleados</p>
            </div>
          )}
        </div>
      </Card>

      {/* Modal de Crear/Editar Empleado */}
      <Modal
        isOpen={modalAbierto}
        onClose={() => establecerModalAbierto(false)}
        title={modoEdicion ? 'Editar Empleado' : 'Nuevo Empleado'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nombre de usuario"
              value={formulario.username}
              onChange={(e) => manejarCambioFormulario('username', e.target.value)}
              placeholder="usuario123"
              required
            />
            <Input
              label="Email"
              type="email"
              value={formulario.email}
              onChange={(e) => manejarCambioFormulario('email', e.target.value)}
              placeholder="email@empresa.com"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nombre"
              value={formulario.first_name}
              onChange={(e) => manejarCambioFormulario('first_name', e.target.value)}
              placeholder="Juan"
            />
            <Input
              label="Apellido"
              value={formulario.last_name}
              onChange={(e) => manejarCambioFormulario('last_name', e.target.value)}
              placeholder="Pérez"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Teléfono"
              value={formulario.telefono}
              onChange={(e) => manejarCambioFormulario('telefono', e.target.value)}
              placeholder="+593 999 999 999"
            />
            <Input
              label="Fecha de Nacimiento"
              type="date"
              value={formulario.fecha_nacimiento}
              onChange={(e) => manejarCambioFormulario('fecha_nacimiento', e.target.value)}
            />
          </div>

          <Input
            label="Dirección"
            value={formulario.direccion}
            onChange={(e) => manejarCambioFormulario('direccion', e.target.value)}
            placeholder="Calle Principal 123, Quito, Ecuador"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Fecha de Contratación"
              type="date"
              value={formulario.fecha_contratacion}
              onChange={(e) => manejarCambioFormulario('fecha_contratacion', e.target.value)}
            />
            <Input
              label="Salario"
              type="number"
              value={formulario.salario}
              onChange={(e) => manejarCambioFormulario('salario', e.target.value)}
              placeholder="1500.00"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={formulario.is_active}
              onChange={(e) => manejarCambioFormulario('is_active', e.target.checked)}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="is_active" className="text-sm text-slate-700 dark:text-slate-300">
              Empleado activo
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => establecerModalAbierto(false)}>
              Cancelar
            </Button>
            <Button onClick={guardarEmpleado}>{modoEdicion ? 'Actualizar' : 'Crear'} Empleado</Button>
          </div>
        </div>
      </Modal>

      {/* Modal de Confirmación de Eliminación */}
      <Modal
        isOpen={modalEliminar}
        onClose={() => establecerModalEliminar(false)}
        title="Confirmar Eliminación"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            ¿Está seguro que desea eliminar al empleado <strong>{empleadoSeleccionado?.username}</strong>? Esta
            acción no se puede deshacer.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => establecerModalEliminar(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={eliminarEmpleado}>
              Eliminar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EmpleadosPage;
