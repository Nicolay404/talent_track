import React, { useState, useEffect } from 'react';
import { UserPlus, CheckCircle, Clock, FileText, Calendar, Users, Loader2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import onboardingService, { OnboardingProceso, OnboardingStats } from '../../services/onboarding.service';
import { employeeService } from '../../services/employee.service';
import { Employee } from '../../types';

const OnboardingPage: React.FC = () => {
  const [procesos, setProcesos] = useState<OnboardingProceso[]>([]);
  const [stats, setStats] = useState<OnboardingStats | null>(null);
  const [empleados, setEmpleados] = useState<Employee[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
  const [mostrarModalDetalle, setMostrarModalDetalle] = useState(false);
  const [procesoSeleccionado, setProcesoSeleccionado] = useState<OnboardingProceso | null>(null);

  const [formNuevo, setFormNuevo] = useState({
    empleado_id: '',
    puesto: '',
    fecha_inicio: new Date().toISOString().split('T')[0],
    responsable_id: '',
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
      const [procesosData, statsData] = await Promise.all([
        onboardingService.getAll(),
        onboardingService.getStats()
      ]);
      setProcesos(procesosData);
      setStats(statsData);
    } catch (error) {
      console.error('Error al cargar datos de onboarding:', error);
    } finally {
      setCargando(false);
    }
  };

  const handleVerDetalle = (proceso: OnboardingProceso) => {
    setProcesoSeleccionado(proceso);
    setMostrarModalDetalle(true);
  };

  const handleActualizarProgreso = (proceso: OnboardingProceso) => {
    // Por ahora abre el mismo modal de detalle
    setProcesoSeleccionado(proceso);
    setMostrarModalDetalle(true);
  };

  const manejarCambioForm = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormNuevo(prev => ({ ...prev, [name]: value }));
  };

  const handleCrearProceso = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Preparamos los datos para el backend
      const payload = {
        empleado: formNuevo.empleado_id, // Enviamos el ID como espera el backend
        fecha_inicio: formNuevo.fecha_inicio,
        responsable_id: formNuevo.responsable_id,
        estado: 'PENDIENTE'
      };
      
      await onboardingService.create(payload as any);
      setMostrarModalNuevo(false);
      cargarDatos();
      // Resetear form
      setFormNuevo({
        empleado_id: '',
        puesto: '',
        fecha_inicio: new Date().toISOString().split('T')[0],
        responsable_id: '',
      });
    } catch (error) {
      console.error('Error al crear proceso de onboarding:', error);
      alert('No se pudo crear el proceso. Verifique los datos.');
    }
  };

  if (cargando && procesos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="animate-spin text-brand-600 mb-4" size={48} />
        <p className="text-slate-500">Cargando procesos de onboarding...</p>
      </div>
    );
  }

  const tareasOnboarding = [
    'Firma de contrato',
    'Configuración de equipo',
    'Creación de cuentas corporativas',
    'Inducción general de la empresa',
    'Capacitación en herramientas',
    'Presentación al equipo',
    'Revisión de políticas y procedimientos',
    'Asignación de primer proyecto',
    'Evaluación inicial',
    'Feedback de primera semana',
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Onboarding de Empleados</h2>
          <p className="text-slate-500 dark:text-slate-400">Gestiona el proceso de incorporación de nuevos empleados</p>
        </div>
        <Button onClick={() => setMostrarModalNuevo(true)}>
          <UserPlus size={20} className="mr-2" />
          Nuevo Proceso
        </Button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: 'En Progreso', valor: stats?.en_progreso || 0, icono: Clock, color: 'from-orange-500 to-orange-600' },
          { titulo: 'Completados', valor: stats?.completados || 0, icono: CheckCircle, color: 'from-green-500 to-green-600' },
          { titulo: 'Pendientes', valor: stats?.pendiente || 0, icono: Calendar, color: 'from-blue-500 to-blue-600' },
          { titulo: 'Total Activos', valor: stats?.total || 0, icono: Users, color: 'from-purple-500 to-purple-600' },
        ].map((stat, index) => {
          const Icono = stat.icono;
          return (
            <Card key={index}>
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
                <Icono size={24} className="text-white" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stat.valor}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{stat.titulo}</p>
            </Card>
          );
        })}
      </div>

      {/* Lista de procesos activos */}
      <Card title="Procesos de Onboarding Activos">
        <div className="space-y-4">
          {Array.isArray(procesos) && procesos.length > 0 ? (
            procesos.map((proceso) => (
              <div key={proceso.id} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 border-l-4 border-brand-500">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      {proceso.avatar_url ? (
                          <img src={proceso.avatar_url} alt={proceso.nombre_empleado} className="w-10 h-10 rounded-full object-cover border-2 border-brand-200" />
                      ) : (
                          <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold">
                              {proceso.nombre_empleado?.charAt(0)}
                          </div>
                      )}
                      <div>
                          <h4 className="font-semibold text-slate-900 dark:text-white">{proceso.nombre_empleado}</h4>
                          <p className="text-sm text-slate-600 dark:text-slate-400">{proceso.puesto_empleado}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        Ingreso: {new Date(proceso.fecha_inicio).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <FileText size={12} />
                        {proceso.tareas_completadas}/{proceso.total_tareas} tareas
                      </span>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <span className="text-2xl font-bold text-brand-600">{proceso.progreso}%</span>
                    <span className={`block text-xs mt-1 px-2 py-1 rounded-full ${
                    proceso.estado?.toLowerCase() === 'completado' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                    'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                  }`}>
                    {proceso.estado?.toLowerCase() === 'completado' ? 'Completado' : 'En progreso'}
                    </span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 mb-3">
                  <div 
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      proceso.progreso === 100 ? 'bg-gradient-to-r from-green-500 to-green-600' :
                      'bg-gradient-to-r from-brand-500 to-brand-600'
                    }`}
                    style={{ width: `${proceso.progreso}%` }}
                  ></div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleVerDetalle(proceso)}>Ver Detalle</Button>
                  <Button size="sm" variant="outline" onClick={() => handleActualizarProgreso(proceso)}>Actualizar Progreso</Button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10">
              <Users className="mx-auto text-slate-300 mb-3" size={48} />
              <p className="text-slate-500">No hay procesos de onboarding activos en este momento.</p>
            </div>
          )}
        </div>
      </Card>

      {/* Checklist estándar */}
      <Card title="Checklist Estándar de Onboarding">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tareasOnboarding.map((tarea, index) => (
            <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
              <CheckCircle size={20} className="text-brand-600 flex-shrink-0" />
              <span className="text-sm text-slate-900 dark:text-white">{tarea}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Timeline de onboarding */}
      <Card title="Timeline Típico de Onboarding">
        <div className="space-y-4">
          {[
            { fase: 'Día 1', actividades: 'Bienvenida, firma de documentos, configuración inicial', duracion: '1 día' },
            { fase: 'Semana 1', actividades: 'Inducción general, capacitaciones básicas, presentación al equipo', duracion: '5 días' },
            { fase: 'Semana 2-4', actividades: 'Capacitación específica del puesto, primeros proyectos asignados', duracion: '3 semanas' },
            { fase: 'Mes 2-3', actividades: 'Integración completa, evaluación inicial, feedback', duracion: '2 meses' },
          ].map((etapa, index) => (
            <div key={index} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white font-bold">
                  {index + 1}
                </div>
                {index < 3 && <div className="w-0.5 h-16 bg-slate-200 dark:bg-slate-700 mt-2"></div>}
              </div>
              <div className="flex-1 pb-8">
                <h4 className="font-semibold text-slate-900 dark:text-white mb-1">{etapa.fase}</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">{etapa.actividades}</p>
                <span className="text-xs text-slate-500 dark:text-slate-500">Duración: {etapa.duracion}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Modal nuevo proceso */}
      {mostrarModalNuevo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-lg w-full">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Nuevo Proceso de Onboarding</h3>
            <form className="space-y-4" onSubmit={handleCrearProceso}>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Empleado *
                </label>
                <select
                  name="empleado_id"
                  required
                  value={formNuevo.empleado_id}
                  onChange={manejarCambioForm}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">Seleccione un empleado...</option>
                  {empleados.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nombres} {emp.apellidos}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Puesto
                </label>
                <input
                  type="text"
                  name="puesto"
                  value={formNuevo.puesto}
                  onChange={manejarCambioForm}
                  placeholder="Cargo del empleado"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Fecha de Ingreso *
                </label>
                <input
                  type="date"
                  name="fecha_inicio"
                  required
                  value={formNuevo.fecha_inicio}
                  onChange={manejarCambioForm}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Responsable de Onboarding *
                </label>
                <select
                  name="responsable_id"
                  required
                  value={formNuevo.responsable_id}
                  onChange={manejarCambioForm}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">Seleccione un responsable...</option>
                  {empleados.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.nombres} {emp.apellidos}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <Button type="button" variant="outline" onClick={() => setMostrarModalNuevo(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Crear Proceso</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Modal Detalle de Proceso */}
      {mostrarModalDetalle && procesoSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-xl">
                  {procesoSeleccionado.nombre_empleado?.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    Onboarding: {procesoSeleccionado.nombre_empleado}
                  </h3>
                  <p className="text-sm text-slate-500">{procesoSeleccionado.puesto_empleado}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-3xl font-bold text-brand-600">{procesoSeleccionado.progreso}%</span>
                <p className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Progreso Total</p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Info General */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500 uppercase">Fecha de Inicio</p>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {new Date(procesoSeleccionado.fecha_inicio).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Estado Actual</p>
                  <p className="font-medium text-slate-900 dark:text-white">{procesoSeleccionado.estado}</p>
                </div>
              </div>

              {/* Lista de Tareas (Mock) */}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                  <CheckCircle size={18} className="text-brand-600" />
                  Checklist de Tareas
                </h4>
                <div className="space-y-2">
                  {tareasOnboarding.map((tarea, index) => {
                    // Simulamos que las primeras N tareas están completas según el progreso real
                    const completada = index < (procesoSeleccionado.tareas_completadas || 0);
                    return (
                      <div 
                        key={index} 
                        className={`flex items-center justify-between p-3 rounded-md border ${
                          completada ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-white border-slate-200 dark:bg-slate-800 dark:border-slate-700'
                        }`}
                      >
                        <span className={`text-sm ${completada ? 'text-green-700 dark:text-green-300 line-through' : 'text-slate-700 dark:text-slate-300'}`}>
                          {tarea}
                        </span>
                        {completada ? (
                          <CheckCircle size={16} className="text-green-600" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-slate-300"></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-8 pt-4 border-t border-slate-200 dark:border-slate-700">
              <Button variant="outline" onClick={() => setMostrarModalDetalle(false)}>
                Cerrar
              </Button>
              <Button onClick={() => alert('Función de actualización en desarrollo')}>
                Guardar Cambios
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default OnboardingPage;
