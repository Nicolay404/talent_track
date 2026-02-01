import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { UserPlus, CheckCircle, Clock, FileText, Calendar, Users, Loader2, ChevronRight, Trash2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import onboardingService, { OnboardingProceso, OnboardingStats } from '../../services/onboarding.service';
import { employeeService } from '../../services/employee.service';
import { Employee } from '../../types';
import { toast } from 'react-toastify';
import UserAvatar from '../../components/ui/UserAvatar';

const OnboardingPage: React.FC = () => {
  const { t } = useTranslation();
  const [procesos, setProcesos] = useState<OnboardingProceso[]>([]);
  const [stats, setStats] = useState<OnboardingStats | null>(null);
  const [empleados, setEmpleados] = useState<Employee[]>([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoTarea, setCargandoTarea] = useState<number | null>(null);
  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false);
  const [procesoSeleccionado, setProcesoSeleccionado] = useState<OnboardingProceso | null>(null);

  const [formNuevo, setFormNuevo] = useState({
    empleado_id: '',
    fecha_inicio: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    cargarDatos();
    cargarEmpleados();
  }, []);

  const cargarEmpleados = async () => {
    try {
      const data = await employeeService.getAll();
      setEmpleados(data);
    } catch (error) {
      console.error('Error al cargar empleados:', error);
    }
  };

  const cargarDatos = async () => {
    try {
      setCargando(true);
      // Consumimos el endpoint de activos y stats
      const [procesosData, statsData] = await Promise.all([
        onboardingService.getActiveProcesses(),
        onboardingService.getStats()
      ]);
      setProcesos(procesosData);
      setStats(statsData);
    } catch (error) {
      console.error('Error al cargar datos de onboarding:', error);
      toast.error(t('rrhh.onboarding.messages.loadError'));
    } finally {
      setCargando(false);
    }
  };

  const handleVerDetalle = async (proceso: OnboardingProceso) => {
    try {
      setMostrarModalDetalle(true);
      // Cargamos el detalle completo (esto activa la auto-reparación en el backend si el proceso está vacío)
      const detalle = await onboardingService.getById(proceso.id);
      setProcesoSeleccionado(detalle);
    } catch (error) {
      console.error('Error al cargar detalle:', error);
      toast.error(t('common.error'));
    }
  };

  const handleEliminarProceso = async () => {
    if (!procesoSeleccionado) return;

    if (!window.confirm(t('rrhh.onboarding.messages.confirmDelete'))) {
      return;
    }

    try {
      setCargando(true);
      await onboardingService.delete(procesoSeleccionado.id);
      toast.success(t('rrhh.onboarding.messages.deleteSuccess'));
      setMostrarModalDetalle(false);
      setProcesoSeleccionado(null);
      await cargarDatos();
    } catch (error) {
      console.error('Error al eliminar proceso:', error);
      toast.error(t('rrhh.onboarding.messages.deleteError'));
    } finally {
      setCargando(false);
    }
  };

  const handleToggleTask = async (taskId: number, currentStatus: boolean) => {
    if (!procesoSeleccionado) return;

    // --- OPTIMISTIC UI UPDATE ---
    // 1. Clonamos el estado actual para revertir en caso de fallo
    const prevProceso = { ...procesoSeleccionado };
    const prevProcesosList = [...procesos];

    // 2. Aplicamos cambio inmediato en la interfaz
    const nuevasTareas = procesoSeleccionado.tareas?.map(t =>
      t.id === taskId ? { ...t, completada: !currentStatus } : t
    );

    // Calculamos progreso local aproximado (opcional, el backend lo devolverá exacto)
    const total = nuevasTareas?.length || 1;
    const completadas = nuevasTareas?.filter(t => t.completada).length || 0;
    const nuevoProgresoLocal = Math.round((completadas / total) * 100);

    const procesoActualizado = {
      ...procesoSeleccionado,
      tareas: nuevasTareas,
      progreso: nuevoProgresoLocal,
      tareas_completadas: completadas
    };

    setProcesoSeleccionado(procesoActualizado);
    setProcesos(prev => prev.map(p => p.id === procesoSeleccionado.id ? procesoActualizado : p));

    try {
      setCargandoTarea(taskId);
      // 3. Llamada al API (Toggle)
      const result = await onboardingService.toggleTask(taskId);

      // 4. Sincronizamos con el progreso real del backend
      const procesoFinal = {
        ...procesoActualizado,
        progreso: result.nuevo_progreso,
        estado: result.estado as any
      };

      setProcesoSeleccionado(procesoFinal);
      setProcesos(prev => prev.map(p => p.id === procesoSeleccionado.id ? procesoFinal : p));

      if (result.completada) {
        toast.success(t('rrhh.onboarding.messages.taskCompleted'));
      }

    } catch (error) {
      console.error('Error al cambiar estado de tarea:', error);
      toast.error(t('common.error'));
      // 5. ROLLBACK en caso de error
      setProcesoSeleccionado(prevProceso);
      setProcesos(prevProcesosList);
    } finally {
      setCargandoTarea(null);
    }
  };

  const manejarCambioForm = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormNuevo(prev => ({ ...prev, [name]: value }));
  };

  const handleCrearProceso = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        empleado: formNuevo.empleado_id,
        fecha_inicio: formNuevo.fecha_inicio,
      };

      await onboardingService.create(payload as any);
      setMostrarModalNuevo(false);
      toast.success(t('rrhh.onboarding.messages.createSuccess'));
      cargarDatos();
      setFormNuevo({
        empleado_id: '',
        fecha_inicio: new Date().toISOString().split('T')[0],
      });
    } catch (error: any) {
      console.error('Error al crear proceso:', error);

      // Intentamos extraer un mensaje de error específico del backend
      let mensajeError = t('rrhh.onboarding.messages.createError');
      if (error.response?.data) {
        const data = error.response.data;
        if (data.detail) {
          mensajeError = data.detail;
        } else if (data.empleado) {
          mensajeError = Array.isArray(data.empleado) ? data.empleado[0] : data.empleado;
        } else if (data.non_field_errors) {
          mensajeError = data.non_field_errors[0];
        }
      }

      toast.error(mensajeError);
    }
  };

  if (cargando && procesos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="animate-spin text-brand-600 mb-4" size={48} />
        <p className="text-slate-500">{t('rrhh.onboarding.loading')}</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('rrhh.onboarding.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">{t('rrhh.onboarding.subtitle')}</p>
        </div>
        <Button onClick={() => setMostrarModalNuevo(true)}>
          <UserPlus size={20} className="mr-2" />
          {t('rrhh.onboarding.startOnboarding')}
        </Button>
      </div>

      {/* Estadísticas Reales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: t('rrhh.onboarding.stats.inProgress'), valor: stats?.en_progreso || 0, icono: Clock, color: 'from-orange-500 to-orange-600' },
          { titulo: t('rrhh.onboarding.stats.completed'), valor: stats?.completados || 0, icono: CheckCircle, color: 'from-green-500 to-green-600' },
          { titulo: t('rrhh.onboarding.stats.pending'), valor: stats?.pendiente || 0, icono: Calendar, color: 'from-blue-500 to-blue-600' },
          { titulo: t('rrhh.onboarding.stats.totalHistory'), valor: stats?.total || 0, icono: Users, color: 'from-purple-500 to-purple-600' },
        ].map((stat, index) => {
          const Icono = stat.icono;
          return (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3 shadow-sm`}>
                <Icono size={24} className="text-white" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white uppercase tracking-tighter">{stat.valor}</h3>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">{stat.titulo}</p>
            </Card>
          );
        })}
      </div>

      {/* Lista de procesos activos (API CONSUMPTION) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={t('rrhh.onboarding.activeProcesses')} className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {procesos.length > 0 ? (
              procesos.map((proceso) => (
                <div
                  key={proceso.id}
                  className="group relative p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-500 transition-all cursor-pointer shadow-sm hover:shadow-md"
                  onClick={() => handleVerDetalle(proceso)}
                >
                  <div className="flex items-center gap-4 mb-4">
                    <div className="relative">
                      <UserAvatar
                        src={proceso.avatar_url}
                        name={proceso.nombre_empleado}
                        size={56}
                        className="border-2 border-brand-100"
                      />
                      <div className="absolute -bottom-1 -right-1 bg-white dark:bg-slate-900 rounded-full p-1 shadow-sm">
                        <div className={`w-3 h-3 rounded-full ${proceso.progreso === 100 ? 'bg-green-500' : 'bg-orange-500 animate-pulse'}`}></div>
                      </div>
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <h4 className="font-bold text-slate-900 dark:text-white truncate">{proceso.nombre_empleado}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-medium">{proceso.puesto_empleado}</p>
                    </div>
                    <ChevronRight className="text-slate-300 group-hover:text-brand-500 transition-colors" size={20} />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">{t('rrhh.onboarding.progress')}</span>
                      <span className="text-sm font-black text-brand-600">{proceso.progreso}%</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${proceso.progreso === 100 ? 'bg-green-500' : 'bg-brand-500'
                          }`}
                        style={{ width: `${proceso.progreso}%` }}
                      ></div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase pt-1">
                      <span className="flex items-center gap-1">
                        <Calendar size={10} /> {new Date(proceso.fecha_inicio).toLocaleDateString()}
                      </span>
                      <span>{proceso.tareas_completadas}/{proceso.total_tareas} {t('rrhh.onboarding.tasks')}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                <Users className="mx-auto text-slate-300 mb-3" size={48} />
                <p className="text-slate-500 font-medium">{t('rrhh.onboarding.noActiveProcesses')}</p>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => setMostrarModalNuevo(true)}>
                  {t('rrhh.onboarding.startFirstProcess')}
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Modal Detalle + Checklist Interactivo */}
      {mostrarModalDetalle && procesoSeleccionado && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="max-w-2xl w-full max-h-[90vh] flex flex-col p-0 overflow-hidden shadow-2xl border-none">
            <div className="p-6 bg-gradient-to-r from-brand-600 to-brand-700 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    src={procesoSeleccionado.avatar_url}
                    name={procesoSeleccionado.nombre_empleado}
                    size={64}
                    className="rounded-2xl border border-white/30"
                  />
                  <div>
                    <h3 className="text-2xl font-black">{procesoSeleccionado.nombre_empleado}</h3>
                    <p className="text-brand-100 font-medium flex items-center gap-2">
                      <FileText size={14} /> {procesoSeleccionado.puesto_empleado}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-black">{procesoSeleccionado.progreso}%</div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-brand-200">{t('rrhh.onboarding.modal.completed')}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t('rrhh.onboarding.modal.startDate')}</p>
                  <p className="font-bold text-slate-700 dark:text-slate-200">
                    {new Date(procesoSeleccionado.fecha_inicio).toLocaleDateString()}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t('rrhh.onboarding.modal.status')}</p>
                  <span className={`text-xs font-black px-2 py-0.5 rounded-full ${procesoSeleccionado.progreso === 100 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                    {procesoSeleccionado.estado}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white mb-4 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle size={18} className="text-brand-600" />
                  {t('rrhh.onboarding.modal.tasksList')}
                </h4>
                <div className="space-y-3">
                  {procesoSeleccionado.tareas && procesoSeleccionado.tareas.length > 0 ? (
                    procesoSeleccionado.tareas.map((tarea) => (
                      <div
                        key={tarea.id}
                        className={`group flex items-center gap-4 p-4 rounded-xl border transition-all ${tarea.completada
                            ? 'bg-green-50/50 border-green-100 opacity-75'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-brand-300'
                          }`}
                      >
                        <div
                          className={`flex-shrink-0 w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors cursor-pointer ${tarea.completada
                              ? 'bg-green-500 border-green-500 text-white'
                              : 'border-slate-300 group-hover:border-brand-500'
                            }`}
                          onClick={() => handleToggleTask(tarea.id, tarea.completada)}
                        >
                          {cargandoTarea === tarea.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : tarea.completada ? (
                            <CheckCircle size={14} />
                          ) : null}
                        </div>
                        <div className="flex-1">
                          <h5 className={`text-sm font-bold transition-all ${tarea.completada
                              ? 'text-slate-400 line-through'
                              : 'text-slate-800 dark:text-slate-200'
                            }`}>
                            {tarea.titulo}
                          </h5>
                          <p className={`text-xs font-medium transition-all ${tarea.completada ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                            }`}>
                            {t('rrhh.onboarding.modal.responsible')}: <span className={tarea.completada ? 'text-slate-300' : 'text-brand-600'}>{tarea.rol_responsable}</span> • {t('rrhh.onboarding.modal.suggestedDay')}: {tarea.dia_esperado}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-4 text-slate-400 text-sm">{t('rrhh.onboarding.modal.noTasks')}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
              <Button
                variant="outline"
                className="w-full sm:w-auto text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                onClick={handleEliminarProceso}
              >
                <Trash2 size={16} className="mr-2" />
                {t('rrhh.onboarding.modal.deleteProcess')}
              </Button>
              <Button variant="outline" className="w-full sm:w-auto" onClick={() => setMostrarModalDetalle(false)}>
                {t('rrhh.onboarding.modal.closePanel')}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Modal Nuevo (Simplificado) */}
      {mostrarModalNuevo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full p-8">
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">{t('rrhh.onboarding.modal.newTitle')}</h3>
            <p className="text-sm text-slate-500 mb-6 font-medium">{t('rrhh.onboarding.modal.newSubtitle')}</p>
            <form className="space-y-4" onSubmit={handleCrearProceso}>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">{t('rrhh.onboarding.modal.selectEmployee')}</label>
                <select
                  name="empleado_id"
                  required
                  value={formNuevo.empleado_id}
                  onChange={manejarCambioForm}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                >
                  <option value="">{t('rrhh.onboarding.modal.searchEmployee')}</option>
                  {empleados.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.nombres} {emp.apellidos}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">{t('rrhh.onboarding.modal.entryDate')}</label>
                <input
                  type="date"
                  name="fecha_inicio"
                  required
                  value={formNuevo.fecha_inicio}
                  onChange={manejarCambioForm}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setMostrarModalNuevo(false)}>{t('rrhh.onboarding.modal.cancel')}</Button>
                <Button type="submit" className="flex-1">{t('rrhh.onboarding.modal.startFlow')}</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default OnboardingPage;
