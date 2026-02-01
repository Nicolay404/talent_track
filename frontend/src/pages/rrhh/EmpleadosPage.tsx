import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Plus, Edit, Trash2, Mail, Phone, Building2, Filter, Download, UserPlus, Users, Briefcase, Shield } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { employeeService } from '../../services/employee.service';
import { branchService } from '../../services/branch.service';
import puestosService from '../../services/puestos.service';
import { Employee, Sucursal, Puesto, UserRole } from '../../types';
import NewEmployeeModal from './modals/NewEmployeeModal';
import UserAvatar from '../../components/ui/UserAvatar';

const EmpleadosPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const [empleados, establecerEmpleados] = useState<Employee[]>([]);
  const [sucursales, establecerSucursales] = useState<Sucursal[]>([]);
  const [puestos, establecerPuestos] = useState<Puesto[]>([]);
  const [empleadosFiltrados, establecerEmpleadosFiltrados] = useState<Employee[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroActivo, establecerFiltroActivo] = useState<'todos' | 'activos' | 'inactivos'>('activos');
  const [filtroPuesto, establecerFiltroPuesto] = useState<string>('todos');
  const [filtroRol, establecerFiltroRol] = useState<string>('todos');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalEliminar, establecerModalEliminar] = useState(false);
  const [empleadoSeleccionado, establecerEmpleadoSeleccionado] = useState<Employee | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  // Mapeo de roles para el filtro
  const rolesOpciones = [
    { value: UserRole.SUPER_ADMIN, label: t('roles.superadmin') },
    { value: UserRole.HR_ADMIN, label: t('roles.admin_rrhh') },
    { value: UserRole.MANAGER, label: t('roles.manager') },
    { value: UserRole.EMPLOYEE, label: t('roles.empleado') },
    { value: UserRole.AUDITOR, label: t('roles.auditor') },
  ];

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
    puesto_id: '',
    estado: 'ACTIVO' as 'ACTIVO' | 'INACTIVO' | 'BAJA',
  });

  useEffect(() => {
    Promise.all([cargarEmpleados(), cargarSucursales(), cargarPuestos()]);
  }, []);

  useEffect(() => {
    filtrarEmpleados();
  }, [empleados, busqueda, filtroActivo, filtroPuesto, filtroRol]);

  const cargarSucursales = async () => {
    try {
      const datos = await branchService.getAll();
      establecerSucursales(datos);
    } catch (error) {
      console.error('Error al cargar sucursales:', error);
    }
  };

  const cargarPuestos = async () => {
    try {
      const datos = await puestosService.listarPuestos();
      establecerPuestos(datos);
    } catch (error) {
      console.error('Error al cargar puestos:', error);
    }
  };

  const cargarEmpleados = async () => {
    try {
      establecerCargando(true);
      const datos = await employeeService.getAll();
      establecerEmpleados(datos);
    } catch (error) {
      console.error('Error al cargar empleados:', error);
      toast.error(t('common.error'));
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

    // Filtrar por puesto
    if (filtroPuesto !== 'todos') {
      resultado = resultado.filter(emp =>
        emp.puesto?.toString() === filtroPuesto ||
        emp.puesto_id?.toString() === filtroPuesto
      );
    }

    // Filtrar por rol
    if (filtroRol !== 'todos') {
      resultado = resultado.filter(emp => emp.roles?.includes(filtroRol));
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
      puesto_id: '',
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
        toast.success(t('employees.successUpdate'));
        establecerModalAbierto(false);
        cargarEmpleados();
      } else {
        const nuevoEmpleado = await employeeService.create(datosEmpleado);
        toast.success(t('employees.successCreate'));
        establecerModalAbierto(false);
        cargarEmpleados();

        if (window.confirm(t('employees.assignContractQuestion'))) {
          navigate(`/rrhh/contratos?empleado_id=${nuevoEmpleado.id}&showModal=true`);
        }
      }
    } catch (error: any) {
      console.error('Error al guardar empleado:', error);
      const mensaje = error.response?.data?.detalle ||
        error.response?.data?.error ||
        (error.response?.data && typeof error.response.data === 'object' ? Object.values(error.response.data).join(', ') : '') ||
        t('employees.errorProcess');

      toast.error(`${t('common.error')}: ${mensaje}`);
    }
  };

  const eliminarEmpleado = async () => {
    if (!empleadoSeleccionado) return;

    try {
      await employeeService.delete(empleadoSeleccionado.id);
      toast.success(t('employees.successDelete'));
      establecerModalEliminar(false);
      cargarEmpleados();
    } catch (error) {
      console.error('Error al eliminar empleado:', error);
      toast.error(t('employees.errorDelete'));
    }
  };

  const exportarEmpleados = () => {
    const encabezados = [
      t('employees.code', 'Código'),
      t('employees.email', 'Email'),
      t('employees.firstName', 'Nombre'),
      t('employees.lastName', 'Apellido'),
      t('employees.phone', 'Teléfono'),
      t('employees.status', 'Estado')
    ];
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
          <p className="text-slate-500 dark:text-slate-400">{t('employees.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('employees.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {empleadosFiltrados.length} {t('common.of')} {empleados.length} {t('employees.total').toLowerCase()}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={exportarEmpleados}>
            <Download size={16} /> {t('employees.export')}
          </Button>
          <Button size="sm" className="gap-2" onClick={abrirModalNuevo}>
            <Plus size={16} /> {t('employees.newEmployee')}
          </Button>
        </div>
      </div>

      {/* Estadísticas Rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">{t('employees.total')}</p>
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
              <p className="text-green-100 text-sm mb-1">{t('employees.active')}</p>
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
              <p className="text-orange-100 text-sm mb-1">{t('employees.inactive')}</p>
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
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder={t('employees.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="pl-9 pr-8 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 appearance-none min-w-[140px] cursor-pointer"
                value={filtroRol}
                onChange={(e) => establecerFiltroRol(e.target.value)}
              >
                <option value="todos">{t('employees.allRoles')}</option>
                {rolesOpciones.map(rol => (
                  <option key={rol.value} value={rol.value}>{rol.label}</option>
                ))}
              </select>
              <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-300 pointer-events-none" size={12} />
            </div>

            <div className="relative">
              <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="pl-9 pr-8 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 appearance-none min-w-[140px] cursor-pointer"
                value={filtroPuesto}
                onChange={(e) => establecerFiltroPuesto(e.target.value)}
              >
                <option value="todos">{t('employees.allPositions')}</option>
                {puestos.map(p => (
                  <option key={p.id} value={p.id.toString()}>{p.nombre}</option>
                ))}
              </select>
              <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-300 pointer-events-none" size={12} />
            </div>

            <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${filtroActivo === 'todos'
                  ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-600'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
                onClick={() => establecerFiltroActivo('todos')}
              >
                {t('employees.allStatuses')}
              </button>
              <button
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${filtroActivo === 'activos'
                  ? 'bg-white dark:bg-slate-700 shadow-sm text-green-600'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
                onClick={() => establecerFiltroActivo('activos')}
              >
                {t('employees.active')}
              </button>
              <button
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${filtroActivo === 'inactivos'
                  ? 'bg-white dark:bg-slate-700 shadow-sm text-orange-600'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
                onClick={() => establecerFiltroActivo('inactivos')}
              >
                {t('employees.inactive')}
              </button>
            </div>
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
                  {t('employees.employee')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('employees.contact')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('employees.positionRole')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('employees.status')}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('employees.actions')}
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
                      <UserAvatar
                        src={empleado.foto_url}
                        name={`${empleado.nombres} ${empleado.apellidos}`}
                        size="md"
                      />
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
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm text-slate-900 dark:text-white font-medium">
                        {empleado.puesto_data?.nombre || <span className="text-slate-400">{t('employees.noPosition')}</span>}
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {empleado.roles?.map((rol, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded border border-slate-200 dark:border-slate-600 uppercase font-bold"
                          >
                            {/* Intentar traducir el rol, o mostrarlo tal cual */}
                            {Object.values(UserRole).includes(rol as UserRole) ?
                              rolesOpciones.find(opt => opt.value === rol)?.label || rol :
                              rol}
                          </span>
                        )) || (
                            <span className="text-[10px] text-slate-400 italic">{t('employees.noRoles')}</span>
                          )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${empleado.estado === 'ACTIVO' || empleado.estado === 'activo'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}
                    >
                      {empleado.estado === 'ACTIVO' || empleado.estado === 'activo' ? t('common.active') :
                        empleado.estado === 'BAJA' ? t('common.inactive') :
                          empleado.estado}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-2">
                      {/* Seguridad: Admin RRHH no puede editar a un SuperAdmin */}
                      {(!empleado.roles?.includes('superadmin') || usuario?.roles?.some(r => r.nombre === 'superadmin')) ? (
                        <>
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
                        </>
                      ) : (
                        <div className="flex items-center gap-1 text-slate-400">
                          <span className="text-[10px] italic">{t('employees.protected')}</span>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {empleadosFiltrados.length === 0 && (
            <div className="text-center py-12">
              <p className="text-slate-400">{t('employees.noEmployees')}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Modal de Crear/Editar Empleado */}
      <NewEmployeeModal
        isOpen={modalAbierto}
        onClose={() => establecerModalAbierto(false)}
        onSave={async (datos) => {
          try {
            if (modoEdicion && empleadoSeleccionado) {
              await employeeService.update(empleadoSeleccionado.id, datos);
              toast.success(t('employees.successUpdate'));
            } else {
              const nuevoEmpleado = await employeeService.create(datos);
              toast.success(t('employees.successCreate'));
              if (window.confirm(t('employees.assignContractQuestion'))) {
                navigate(`/rrhh/contratos?empleado_id=${nuevoEmpleado.id}&showModal=true`);
              }
            }
            establecerModalAbierto(false);
            cargarEmpleados();
          } catch (error) {
            toast.error(t('employees.errorProcess'));
          }
        }}
        employee={empleadoSeleccionado}
        sucursales={sucursales}
      />

      {/* Modal de Confirmación de Eliminación */}
      <Modal
        isOpen={modalEliminar}
        onClose={() => establecerModalEliminar(false)}
        title={t('employees.confirmDeleteTitle')}
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            {t('employees.confirmDeleteMessage', { name: `${empleadoSeleccionado?.nombres} ${empleadoSeleccionado?.apellidos}` })}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => establecerModalEliminar(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={eliminarEmpleado}>
              {t('employees.delete')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EmpleadosPage;
