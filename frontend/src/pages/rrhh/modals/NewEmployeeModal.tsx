import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { UserPlus, Clock, Hash, Mail, Phone, Briefcase, MapPin, Calendar, UserCheck, Shield, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'react-toastify';
import Modal from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { turnoService, Turno } from '../../../services/turno.service';
import { employeeService } from '../../../services/employee.service';
import puestosService from '../../../services/puestos.service';
import { Employee, Sucursal, Puesto, UserRole } from '../../../types';
import { useAuth } from '../../../context/AuthContext';

interface NewEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Employee>) => Promise<void>;
  employee?: Employee | null;
  sucursales: Sucursal[];
}

interface FormValues {
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string;
  documento: string;
  password?: string;
  fecha_ingreso: string;
  sucursal_id: string;
  puesto_id: string;
  manager_id: string;
  rol: string;
  turnos: string[];
  estado: string;
}

const HIERARCHY_WEIGHTS: Record<string, number> = {
  [UserRole.SUPER_ADMIN]: 100,
  [UserRole.HR_ADMIN]: 80,
  [UserRole.AUDITOR]: 70,
  [UserRole.MANAGER]: 60,
  [UserRole.EMPLOYEE]: 20,
};

const ALL_ROLES = [
  { value: UserRole.SUPER_ADMIN, label: 'Super Administrador' },
  { value: UserRole.HR_ADMIN, label: 'Administrador RRHH' },
  { value: UserRole.AUDITOR, label: 'Auditor' },
  { value: UserRole.MANAGER, label: 'Gerente / Manager' },
  { value: UserRole.EMPLOYEE, label: 'Colaborador Estándar' },
];

const NewEmployeeModal: React.FC<NewEmployeeModalProps> = ({
  isOpen,
  onClose,
  onSave,
  employee,
  sucursales,
}) => {
  const { usuario: currentUser } = useAuth();
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [puestos, setPuestos] = useState<Puesto[]>([]);
  const [posiblesManagers, setPosiblesManagers] = useState<Employee[]>([]);
  const [cargandoTurnos, setCargandoTurnos] = useState(false);
  const [cargandoData, setCargandoData] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Determinar rol máximo del usuario actual
  const userMaxRole = currentUser?.roles?.reduce((max, role) => {
    const roleName = typeof role === 'string' ? role : role.nombre;
    const weight = HIERARCHY_WEIGHTS[roleName as keyof typeof HIERARCHY_WEIGHTS] || 0;
    return weight > max ? weight : max;
  }, 0) || 0;

  // Filtrar roles que el usuario puede asignar
  const availableRoles = ALL_ROLES.filter(r => {
    const isHrAdmin = userMaxRole === HIERARCHY_WEIGHTS[UserRole.HR_ADMIN];
    // Un Administrador RRHH no puede crear Auditores ni otros Administradores RRHH
    if (isHrAdmin) {
      return HIERARCHY_WEIGHTS[r.value] < HIERARCHY_WEIGHTS[UserRole.AUDITOR];
    }
    // Otros roles (SuperAdmin) pueden asignar según jerarquía ≤
    return HIERARCHY_WEIGHTS[r.value] <= userMaxRole;
  });

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      nombres: '',
      apellidos: '',
      email: '',
      telefono: '',
      documento: '',
      password: '',
      fecha_ingreso: new Date().toISOString().split('T')[0],
      estado: 'ACTIVO',
      sucursal_id: '',
      puesto_id: '',
      manager_id: '',
      rol: UserRole.EMPLOYEE,
      turnos: [],
    }
  });

  const selectedManagerId = watch('manager_id');
  const selectedPuestoId = watch('puesto_id');
  const selectedRol = watch('rol');

  // Filtrar los puestos según el rol seleccionado para evitar inconsistencias
  const puestosFiltradosPorRol = useMemo(() => {
    if (!selectedRol) return puestos;
    return puestos.filter(p => !p.rol_asociado || p.rol_asociado === selectedRol);
  }, [puestos, selectedRol]);

  // Limpiar manager si el rol seleccionado es Manager
  useEffect(() => {
    if (selectedRol === UserRole.MANAGER) {
      setValue('manager_id', '');
    }
  }, [selectedRol, setValue]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setCargandoData(true);
        const [turnosData, puestosData, managersData] = await Promise.all([
          turnoService.getAll(),
          puestosService.listarPuestos(),
          employeeService.getPosiblesManagers()
        ]);
        setTurnos(turnosData);
        setPuestos(Array.isArray(puestosData) ? puestosData : (puestosData as any).results || []);
        setPosiblesManagers(managersData);
      } catch (error) {
        toast.error('Error al cargar datos del formulario');
        console.error(error);
      } finally {
        setCargandoData(false);
      }
    };

    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  // Lógica de validación de unidad: Si se selecciona manager, se bloquea a su sucursal
  useEffect(() => {
    if (selectedManagerId) {
      const manager = posiblesManagers.find(m => m.id.toString() === selectedManagerId);
      if (manager && (manager.sucursal_id || (manager as any).sucursal)) {
        const sucursalId = manager.sucursal_id || (manager as any).sucursal;
        setValue('sucursal_id', sucursalId.toString());
      }
    }
  }, [selectedManagerId, posiblesManagers, setValue]);

  // Lógica de Sincronización de Rol: Al elegir un puesto, se pre-selecciona el rol vinculado
  useEffect(() => {
    if (selectedPuestoId) {
      const puesto = puestos.find(p => p.id.toString() === selectedPuestoId);
      if (puesto && puesto.rol_asociado) {
        setValue('rol', puesto.rol_asociado);
      }
    }
  }, [selectedPuestoId, puestos, setValue]);

  useEffect(() => {
    if (employee) {
      reset({
        nombres: employee.nombres,
        apellidos: employee.apellidos,
        email: employee.email,
        telefono: employee.telefono || '',
        documento: employee.documento || '',
        password: '',
        fecha_ingreso: employee.fecha_contratacion ? employee.fecha_contratacion.split('T')[0] : '',
        sucursal_id: (employee.departamento_id || (employee as any).sucursal || '')?.toString(),
        puesto_id: (employee.puesto_id || employee.puesto)?.toString() || '',
        manager_id: (employee.manager_id || (employee as any).manager || '')?.toString(),
        rol: (employee as any).roles?.[0] || UserRole.EMPLOYEE,
        turnos: employee.turnos?.map(t => typeof t === 'object' ? (t as any).id.toString() : t.toString()) || [],
        estado: employee.estado || 'ACTIVO',
      });
    } else {
      reset({
        nombres: '',
        apellidos: '',
        email: '',
        telefono: '',
        documento: '',
        password: '',
        fecha_ingreso: new Date().toISOString().split('T')[0],
        estado: 'ACTIVO',
        sucursal_id: '',
        puesto_id: '',
        manager_id: '',
        rol: UserRole.EMPLOYEE,
        turnos: [],
      });
    }
  }, [employee, reset, isOpen]);

  const onSubmit = async (data: FormValues) => {
    const employeeData: any = {
      nombres: data.nombres,
      apellidos: data.apellidos,
      email: data.email,
      telefono: data.telefono,
      documento: data.documento,
      password: data.password || undefined,
      fecha_ingreso: data.fecha_ingreso,
      fecha_contratacion: data.fecha_ingreso,
      estado: data.estado as any,
      puesto_id: data.puesto_id ? parseInt(data.puesto_id) : undefined,
      manager_id: data.manager_id ? parseInt(data.manager_id) : undefined,
      rol: data.rol,
      turnos: data.turnos.map(id => parseInt(id)),
      departamento_id: data.sucursal_id || undefined,
      sucursal_id: data.sucursal_id || undefined,
    };

    await onSave(employeeData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={employee ? 'Editar Colaborador' : 'Nuevo Colaborador'}
      size="lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Información Personal */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Hash className="h-4 w-4" />
              Identificación y Perfil
            </h3>
            
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500 uppercase">Código de Empleado</label>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 italic">
                <Hash className="h-4 w-4" />
                <span>{employee?.codigo_empleado || 'Se generará automáticamente'}</span>
              </div>
              <p className="text-[10px] text-slate-400">El código secuencial es gestionado por el backend.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nombres *</label>
                <Input {...register('nombres', { required: true })} placeholder="Ej: Juan Carlos" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Apellidos *</label>
                <Input {...register('apellidos', { required: true })} placeholder="Ej: Pérez" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">DNI / Documento *</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input {...register('documento', { required: true })} className="pl-10" placeholder="12345678" />
                </div>
              </div>
              <div />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Email Corporativo *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input {...register('email', { required: true })} className="pl-10" placeholder="juan.perez@empresa.com" />
              </div>
            </div>

            {!employee && (
              <div>
                <label className="block text-sm font-medium mb-1">Contraseña de acceso *</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input 
                    {...register('password', { required: !employee })} 
                    type={showPassword ? "text" : "password"}
                    className="pl-10 pr-10" 
                    placeholder="••••••••" 
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Teléfono</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input {...register('telefono')} className="pl-10" placeholder="+52 ..." />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/30">
              <label className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase mb-2 flex items-center gap-1">
                <Shield className="h-3 w-3" />
                Rol de Acceso al Sistema *
              </label>
              <select
                {...register('rol', { required: true })}
                className="w-full px-3 py-2 border border-amber-200 dark:border-amber-800 rounded-lg bg-white dark:bg-slate-900 text-sm focus:ring-amber-500"
              >
                {availableRoles.map(role => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-amber-600 dark:text-amber-500 mt-1 italic">
                Solo puedes asignar roles de tu mismo nivel o inferiores.
              </p>
            </div>
          </div>

          {/* Información Laboral */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Asignación Laboral
            </h3>

            {/* Selector de Manager - Oculto para el rol Gerente / Manager */}
            {selectedRol !== UserRole.MANAGER && (
              <div className="p-4 rounded-xl bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm border border-brand-100 dark:border-brand-900/30 space-y-3 transition-all animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-brand-700 dark:text-brand-400 uppercase tracking-tighter flex items-center gap-1">
                    <UserCheck className="h-3 w-3" />
                    Jefe Directo (Manager)
                  </label>
                  {selectedManagerId && (
                    <span className="text-[10px] px-2 py-0.5 bg-brand-50 text-brand-600 rounded-full border border-brand-100 animate-pulse">
                      Unidad Sincronizada
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Shield className="absolute left-3 top-3 h-4 w-4 text-brand-400" />
                  <select
                    {...register('manager_id')}
                    className="w-full pl-10 pr-3 py-2.5 border border-brand-200 dark:border-slate-700 rounded-lg bg-white/80 dark:bg-slate-900/80 focus:ring-2 focus:ring-brand-500 transition-all text-sm"
                  >
                    <option value="">Sin Jefe Directo (Reporta a RRHH)</option>
                    {posiblesManagers.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.nombres} {m.apellidos} ({m.puesto_nombre || 'Manager'})
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[10px] text-slate-500">
                  Al seleccionar un jefe, se heredará automáticamente su sucursal y unidad de costo.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Puesto / Cargo *</label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <select
                    {...register('puesto_id', { required: true })}
                    className="w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                  >
                    <option value="">Seleccione puesto</option>
                    {puestosFiltradosPorRol.map(p => (
                      <option key={p.id} value={p.id}>{p.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Sucursal / Sede *</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <select
                    {...register('sucursal_id', { required: true })}
                    disabled={!!selectedManagerId}
                    className={`w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 ${
                      selectedManagerId ? 'opacity-60 cursor-not-allowed bg-slate-50' : ''
                    }`}
                  >
                    <option value="">Seleccione...</option>
                    {sucursales.map(s => (
                      <option key={s.id} value={s.id}>{s.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="text-sm font-bold mb-1 text-brand-600 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Turnos y Horarios *
              </label>
              <div className="grid grid-cols-1 gap-2 p-3 border border-slate-200 dark:border-slate-700 rounded-lg max-h-48 overflow-y-auto">
                {cargandoTurnos ? (
                  <p className="text-xs text-slate-400 italic">Cargando turnos...</p>
                ) : turnos.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No hay turnos configurados</p>
                ) : (
                  turnos.map(t => (
                    <label key={t.id} className="flex items-center gap-3 p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded cursor-pointer transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
                      <input
                        type="checkbox"
                        value={t.id}
                        {...register('turnos', { required: 'Debe seleccionar al menos un turno' })}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-4 w-4"
                      />
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{t.nombre}</span>
                        <span className="text-[10px] text-slate-500">{t.hora_entrada.substring(0,5)} - {t.hora_salida.substring(0,5)}</span>
                      </div>
                    </label>
                  ))
                )}
              </div>
              {errors.turnos && <p className="text-xs text-red-500 mt-1">{errors.turnos.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Fecha Ingreso</label>
                <Input type="date" {...register('fecha_ingreso', { required: true })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estado</label>
                <select
                  {...register('estado')}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="ACTIVO">Activo</option>
                  <option value="INACTIVO">Inactivo</option>
                  <option value="BAJA">Baja</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" className="px-8 shadow-lg shadow-brand-500/20">
            {employee ? 'Guardar Cambios' : 'Registrar Colaborador'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewEmployeeModal;
