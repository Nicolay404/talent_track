import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { UserPlus, Clock, Hash, Mail, Phone, Briefcase, MapPin, Calendar } from 'lucide-react';
import { toast } from 'react-toastify';
import Modal from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { turnoService, Turno } from '../../../services/turno.service';
import { Employee, Sucursal } from '../../../types';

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
  fecha_ingreso: string;
  sucursal_id: string;
  puesto_id: string;
  turnos: string[];
  estado: string;
}

const NewEmployeeModal: React.FC<NewEmployeeModalProps> = ({
  isOpen,
  onClose,
  onSave,
  employee,
  sucursales,
}) => {
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [cargandoTurnos, setCargandoTurnos] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      nombres: '',
      apellidos: '',
      email: '',
      telefono: '',
      fecha_ingreso: new Date().toISOString().split('T')[0],
      estado: 'ACTIVO',
      sucursal_id: '',
      puesto_id: '',
      turnos: [],
    }
  });

  useEffect(() => {
    const fetchTurnos = async () => {
      try {
        setCargandoTurnos(true);
        const data = await turnoService.getAll();
        setTurnos(data);
      } catch (error) {
        toast.error('Error al cargar la lista de turnos');
      } finally {
        setCargandoTurnos(false);
      }
    };

    if (isOpen) {
      fetchTurnos();
    }
  }, [isOpen]);

  useEffect(() => {
    if (employee) {
      console.log('Cargando empleado en modal:', employee);
      reset({
        nombres: employee.nombres,
        apellidos: employee.apellidos,
        email: employee.email,
        telefono: employee.telefono || '',
        fecha_ingreso: employee.fecha_contratacion ? employee.fecha_contratacion.split('T')[0] : '',
        sucursal_id: (employee.departamento_id || (employee as any).sucursal || '')?.toString(),
        puesto_id: (employee.puesto_id || employee.puesto)?.toString() || '',
        turnos: employee.turnos?.map(t => typeof t === 'object' ? (t as any).id.toString() : t.toString()) || [],
        estado: employee.estado || 'ACTIVO',
      });
    } else {
      reset({
        nombres: '',
        apellidos: '',
        email: '',
        telefono: '',
        fecha_ingreso: new Date().toISOString().split('T')[0],
        estado: 'ACTIVO',
        sucursal_id: '',
        puesto_id: '',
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
      fecha_ingreso: data.fecha_ingreso,
      fecha_contratacion: data.fecha_ingreso,
      estado: data.estado as any,
      puesto_id: data.puesto_id ? parseInt(data.puesto_id) : undefined,
      turnos: data.turnos.map(id => parseInt(id)),
      departamento_id: data.sucursal_id || undefined,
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

            <div>
              <label className="block text-sm font-medium mb-1">Email Corporativo *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input {...register('email', { required: true })} className="pl-10" placeholder="juan.perez@empresa.com" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Teléfono</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input {...register('telefono')} className="pl-10" placeholder="+52 ..." />
              </div>
            </div>
          </div>

          {/* Información Laboral */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Briefcase className="h-4 w-4" />
              Asignación Laboral
            </h3>

            <div>
              <label className="block text-sm font-medium mb-1">Sucursal / Sede *</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <select
                  {...register('sucursal_id', { required: true })}
                  className="w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="">Seleccione una sucursal</option>
                  {sucursales.map(s => (
                    <option key={s.id} value={s.id}>{s.nombre}</option>
                  ))}
                </select>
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
