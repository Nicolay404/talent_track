import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, Mail, Phone, Building2, Filter, Download, UserPlus, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { employeeService } from '../../services/employee.service';
import { branchService } from '../../services/branch.service';
import { Employee, Sucursal } from '../../types';

const EmpleadosPage: React.FC = () => {
  const navigate = useNavigate();
  const [empleados, establecerEmpleados] = useState<Employee[]>([]);
  const [sucursales, establecerSucursales] = useState<Sucursal[]>([]);
  const [empleadosFiltrados, establecerEmpleadosFiltrados] = useState<Employee[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroActivo, establecerFiltroActivo] = useState<'todos' | 'activos' | 'inactivos'>('activos');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalEliminar, establecerModalEliminar] = useState(false);
  const [empleadoSeleccionado, establecerEmpleadoSeleccionado] = useState<Employee | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  // Estados del formulario
  const [formulario, establecerFormulario] = useState({
    codigo_empleado: '',
    documento: '',
    email: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    direccion: '',
    fecha_nacimiento: '',
    fecha_contratacion: '',
    manager_id: '',
    departamento_id: '',
    estado: 'ACTIVO' as 'ACTIVO' | 'INACTIVO' | 'BAJA',
  });

  useEffect(() => {
    Promise.all([cargarEmpleados(), cargarSucursales()]);
  }, []);

  useEffect(() => {
    filtrarEmpleados();
  }, [empleados, busqueda, filtroActivo]);

  const cargarSucursales = async () => {
    try {
      const datos = await branchService.getAll();
      establecerSucursales(datos);
    } catch (error) {
      console.error('Error al cargar sucursales:', error);
      toast.error('No se pudieron cargar las sucursales. Intente de nuevo.');
    }
  };

  const cargarEmpleados = async () => {
    try {
      establecerCargando(true);
      const datos = await employeeService.getAll();
      establecerEmpleados(datos);
    } catch (error) {
      console.error('Error al cargar empleados:', error);
      toast.error('Error al conectar con el servidor. Verifique su conexión.');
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
          emp.codigo_empleado?.toLowerCase().includes(terminoBusqueda) ||
          emp.email?.toLowerCase().includes(terminoBusqueda) ||
          emp.nombres?.toLowerCase().includes(terminoBusqueda) ||
          emp.apellidos?.toLowerCase().includes(terminoBusqueda)
      );
    }

    // Filtrar por estado
    if (filtroActivo === 'activos') {
      resultado = resultado.filter((emp) => emp.estado === 'ACTIVO' || emp.estado === 'activo');
    } else if (filtroActivo === 'inactivos') {
      resultado = resultado.filter((emp) => emp.estado !== 'ACTIVO' && emp.estado !== 'activo');
    }

    establecerEmpleadosFiltrados(resultado);
  };

  const abrirModalNuevo = () => {
    establecerModoEdicion(false);
    establecerEmpleadoSeleccionado(null);
    establecerFormulario({
      codigo_empleado: '',
      documento: '',
      email: '',
      nombres: '',
      apellidos: '',
      telefono: '',
      direccion: '',
      fecha_nacimiento: '',
      fecha_contratacion: '',
      manager_id: '',
      departamento_id: '',
      estado: 'ACTIVO',
    });
    establecerModalAbierto(true);
  };

  const abrirModalEditar = (empleado: Employee) => {
    establecerModoEdicion(true);
    establecerEmpleadoSeleccionado(empleado);
    establecerFormulario({
      codigo_empleado: empleado.codigo_empleado || '',
      documento: empleado.documento || '',
      email: empleado.email || '',
      nombres: empleado.nombres || '',
      apellidos: empleado.apellidos || '',
      telefono: empleado.telefono || '',
      direccion: empleado.direccion || '',
      fecha_nacimiento: empleado.fecha_nacimiento || '',
      fecha_contratacion: empleado.fecha_contratacion || '',
      manager_id: empleado.manager?.toString() || '',
      departamento_id: empleado.departamento_id || (empleado as any).sucursal || '',
      puesto_id: empleado.puesto?.toString() || '',
      estado: (empleado.estado?.toUpperCase() || 'ACTIVO') as 'ACTIVO' | 'INACTIVO' | 'BAJA',
    });
    establecerModalAbierto(true);
  };

  const abrirModalEliminar = (empleado: Employee) => {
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
        departamento_id: formulario.departamento_id || null,
        puesto: formulario.puesto_id ? parseInt(formulario.puesto_id) : null,
        manager: formulario.manager_id ? parseInt(formulario.manager_id) : null,
      };

      if (modoEdicion && empleadoSeleccionado) {
        await employeeService.update(empleadoSeleccionado.id, datosEmpleado);
        toast.success('Empleado actualizado correctamente');
        establecerModalAbierto(false);
        cargarEmpleados();
      } else {
        const nuevoEmpleado = await employeeService.create(datosEmpleado);
        toast.success('Empleado creado exitosamente');
        establecerModalAbierto(false);
        cargarEmpleados();
        
        if (window.confirm("Empleado creado exitosamente. ¿Deseas asignar un contrato ahora?")) {
          navigate(`/rrhh/contratos?empleado_id=${nuevoEmpleado.id}&showModal=true`);
        }
      }
    } catch (error: any) {
      console.error('Error al guardar empleado:', error);
      const mensaje = error.response?.data?.detalle || 
                     error.response?.data?.error || 
                     (error.response?.data && typeof error.response.data === 'object' ? Object.values(error.response.data).join(', ') : '') ||
                     'Error desconocido al guardar el empleado.';
      
      toast.error(`Error: ${mensaje}`);
    }
  };

  const eliminarEmpleado = async () => {
    if (!empleadoSeleccionado) return;

    try {
      await employeeService.delete(empleadoSeleccionado.id);
      toast.success('Empleado eliminado correctamente');
      establecerModalEliminar(false);
      cargarEmpleados();
    } catch (error) {
      console.error('Error al eliminar empleado:', error);
      toast.error('No se pudo eliminar el empleado.');
    }
  };

  const exportarEmpleados = () => {
    const encabezados = ['Código', 'Email', 'Nombre', 'Apellido', 'Teléfono', 'Estado'];
    const filas = empleadosFiltrados.map((emp) => [
      emp.codigo_empleado,
      emp.email,
      emp.nombres,
      emp.apellidos,
      emp.telefono || '',
      emp.estado,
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
              <h3 className="text-3xl font-bold">{empleados.filter((e) => e.estado === 'ACTIVO' || e.estado === 'activo').length}</h3>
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
              <h3 className="text-3xl font-bold">{empleados.filter((e) => e.estado !== 'ACTIVO' && e.estado !== 'activo').length}</h3>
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
              placeholder="Buscar por nombre, email o código..."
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
                            {empleado.nombres?.charAt(0) || 'E'}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          {empleado.nombres} {empleado.apellidos}
                        </div>
                        <div className="text-sm text-slate-500 dark:text-slate-400">ID: {empleado.codigo_empleado}</div>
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
                    {empleado.puesto_data?.nombre || <span className="text-slate-400">Sin puesto</span>}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        empleado.estado === 'ACTIVO' || empleado.estado === 'activo'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}
                    >
                      {empleado.estado}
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
        <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Código Empleado"
              value={formulario.codigo_empleado}
              onChange={(e) => manejarCambioFormulario('codigo_empleado', e.target.value)}
              placeholder="EMP-001"
              required
            />
            <Input
              label="Documento Identidad"
              value={formulario.documento}
              onChange={(e) => manejarCambioFormulario('documento', e.target.value)}
              placeholder="1712345678"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nombres"
              value={formulario.nombres}
              onChange={(e) => manejarCambioFormulario('nombres', e.target.value)}
              placeholder="Juan"
              required
            />
            <Input
              label="Apellidos"
              value={formulario.apellidos}
              onChange={(e) => manejarCambioFormulario('apellidos', e.target.value)}
              placeholder="Pérez"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Email Corporativo"
              type="email"
              value={formulario.email}
              onChange={(e) => manejarCambioFormulario('email', e.target.value)}
              placeholder="email@empresa.com"
              required
            />
            <Input
              label="Teléfono"
              value={formulario.telefono}
              onChange={(e) => manejarCambioFormulario('telefono', e.target.value)}
              placeholder="+593 999 999 999"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium text-xs sm:text-sm">Departamento</span>
              <select
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={formulario.departamento_id}
                onChange={(e) => manejarCambioFormulario('departamento_id', e.target.value)}
                required
              >
                <option value="">Seleccione Departamento</option>
                {sucursales.map((suc) => (
                  <option key={suc.id} value={suc.id}>
                    {suc.nombre} ({suc.tipo})
                  </option>
                ))}
              </select>
            </label>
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
              required
            />
            <div className="flex flex-col gap-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium text-xs sm:text-sm">Líder / Manager / Reporta a</span>
              <select
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={formulario.manager_id}
                onChange={(e) => manejarCambioFormulario('manager_id', e.target.value)}
                required
              >
                <option value="">Seleccione Manager</option>
                {empleados
                  .filter(e => e.estado.toUpperCase() === 'ACTIVO' && (!modoEdicion || e.id !== empleadoSeleccionado?.id))
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nombres} {emp.apellidos}
                    </option>
                  ))
                }
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-sm">
            <span className="text-slate-700 dark:text-slate-300 font-medium text-xs sm:text-sm">Estado</span>
            <select
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={formulario.estado}
              onChange={(e) => manejarCambioFormulario('estado', e.target.value)}
            >
              <option value="ACTIVO">Activo</option>
              <option value="INACTIVO">Inactivo</option>
              <option value="BAJA">Baja</option>
            </select>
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
            ¿Está seguro que desea eliminar al empleado <strong>{empleadoSeleccionado?.nombres} {empleadoSeleccionado?.apellidos}</strong>? Esta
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
