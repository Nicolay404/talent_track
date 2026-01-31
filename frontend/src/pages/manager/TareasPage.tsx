import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, Search, CheckCircle, Clock, AlertCircle, User as UserIcon, Calendar } from 'lucide-react';
import { toast } from 'react-toastify';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { serviciosAPI } from '../../services/serviciosAPI';
import { Task, User } from '../../types';

const TareasPage: React.FC = () => {
  const [tareas, establecerTareas] = useState<Task[]>([]);
  const [tareasFiltradas, establecerTareasFiltradas] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [proyectos, setProyectos] = useState<any[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroEstado, establecerFiltroEstado] = useState<'todas' | 'pendiente' | 'en_progreso' | 'completada'>('todas');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [tareaSeleccionada, establecerTareaSeleccionada] = useState<Task | null>(null);
  
  type FormState = {
    title: string;
    description: string;
    assignedTo: string;
    proyectoId: string;
    dueDate: string;
    priority: 'baja' | 'media' | 'alta';
  };

  const [formulario, establecerFormulario] = useState<FormState>({
    title: '',
    description: '',
    assignedTo: '',
    proyectoId: '',
    dueDate: '',
    priority: 'media',
  });

  const miembrosFiltrados = useMemo(() => {
    if (!formulario.proyectoId) return teamMembers;
    const proyecto = proyectos.find(p => p.id === formulario.proyectoId);
    if (!proyecto || !proyecto.miembros) return teamMembers;
    
    // Si el proyecto tiene miembros definidos, solo mostramos esos
    return teamMembers.filter(m => proyecto.miembros.includes(m.id) || proyecto.lider === m.id);
  }, [formulario.proyectoId, teamMembers, proyectos]);

  const [historialTareas, establecerHistorialTareas] = useState<Record<string, Array<any>>>({});

  

  useEffect(() => {
    filtrarTareas();
  }, [tareas, busqueda, filtroEstado]);

  const cargarTareas = useCallback(async () => {
    try {
      establecerCargando(true);
      
      // 1. Obtener mi perfil para saber mi ID de empleado (Manager)
      const miPerfil = await serviciosAPI.empleados.obtenerMiPerfil();
      
      // 2. Cargar datos en paralelo
      const [datosTareas, datosProyectos, subordinados] = await Promise.all([
        serviciosAPI.tareas.getMyTeamTasks(),
        serviciosAPI.proyectos.listarProyectos(),
        serviciosAPI.tareas.getMySubordinates(),
      ]);
      
      establecerTareas(datosTareas);
      setProyectos(datosProyectos);
      setTeamMembers(subordinados);
      
    } catch (error) {
      console.error('Error al cargar tareas:', error);
      toast.error('Error al cargar datos del equipo');
    } finally {
      establecerCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarTareas();
  }, [cargarTareas]);

  const filtrarTareas = () => {
    let resultado = tareas;

    if (busqueda) {
      const terminoBusqueda = busqueda.toLowerCase();
      resultado = resultado.filter(
        (tarea) =>
          tarea.title?.toLowerCase().includes(terminoBusqueda) ||
          tarea.description?.toLowerCase().includes(terminoBusqueda)
      );
    }

    if (filtroEstado !== 'todas') {
      resultado = resultado.filter((tarea) => tarea.status === filtroEstado);
    }

    establecerTareasFiltradas(resultado);
  };

  const abrirModalNueva = () => {
    establecerTareaSeleccionada(null);
    establecerFormulario({
      title: '',
      description: '',
      assignedTo: '',
      dueDate: '',
      priority: 'media',
    });
    establecerModalAbierto(true);
  };

  const abrirEditar = (tarea: Task) => {
    establecerTareaSeleccionada(tarea);
    establecerFormulario({
      title: tarea.title || '',
      description: tarea.description || '',
      assignedTo: tarea.assignedTo || '',
      proyectoId: (tarea as any).proyecto || '',
      dueDate: tarea.dueDate ? tarea.dueDate.split('T')[0] : '',
      priority: (tarea.priority as any) || 'media',
    });
    establecerModalAbierto(true);
  };

  const manejarCambioFormulario = (campo: keyof FormState, valor: FormState[keyof FormState]) => {
    establecerFormulario((prev) => ({ ...prev, [campo]: valor } as FormState));
  };

  const guardarTarea = async () => {
    try {
      const payload: any = {
        titulo: formulario.title,
        descripcion: formulario.description,
        asignado_a: formulario.assignedTo || null,
        proyecto: formulario.proyectoId || null,
        fecha_vencimiento: formulario.dueDate || null,
        prioridad: formulario.priority,
      };

      if (tareaSeleccionada) {
        await serviciosAPI.tareas.actualizarTarea(tareaSeleccionada.id, payload);
        toast.success('Tarea actualizada con éxito');
      } else {
        await serviciosAPI.tareas.crearTarea(payload);
        toast.success('Tarea creada exitosamente');
      }

      establecerModalAbierto(false);
      establecerTareaSeleccionada(null);
      cargarTareas();
    } catch (error) {
      console.error('Error al guardar tarea:', error);
      toast.error('Error al guardar la tarea');
    }
  };

  const completarTarea = async (id: string) => {
    try {
      await serviciosAPI.tareas.actualizarTarea(id, { estado: 'completada' });
      toast.success('Tarea completada');
      cargarTareas();
    } catch (error) {
      console.error('Error al completar tarea:', error);
      toast.error('Error al completar la tarea');
    }
  };

  const calcularEstadisticas = () => {
    const pendientes = tareas.filter((t) => t.status === 'pendiente').length;
    const enProgreso = tareas.filter((t) => t.status === 'en_progreso').length;
    const completadas = tareas.filter((t) => t.status === 'completada').length;

    return { pendientes, enProgreso, completadas, total: tareas.length };
  };

  const estadisticas = calcularEstadisticas();

  const obtenerColorPrioridad = (prioridad?: string) => {
    switch (prioridad) {
      case 'alta':
      case 'High':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'media':
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'baja':
      case 'Low':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400';
    }
  };

  const obtenerColorEstado = (estado?: string) => {
    switch (estado) {
      case 'completada':
      case 'Completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'en_progreso':
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'pendiente':
      case 'Pending':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400';
    }
  };

  const obtenerNombreAsignado = (id?: string) => {
    if (!id) return null;
    const u = teamMembers.find((m) => m.id === id);
    if (u) return `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email;
    return null;
  };

  const obtenerEtiquetaUsuario = (id?: string, nombre?: string | null) => {
    if (!id) return 'Sin asignar';
    if (nombre && nombre.trim()) return nombre;
    const corto = id.length > 8 ? `${id.slice(0, 4)}…${id.slice(-4)}` : id;
    return `Miembro ${corto}`;
  };

  const obtenerEtiquetaRoles = (usuario?: User | null) => {
    if (!usuario?.roles?.length) return 'Usuario';
    const roleLabels: Record<string, string> = {
      empleado: 'Empleado',
      manager: 'Manager',
      admin_rrhh: 'RRHH',
      superadmin: 'Super Admin',
      auditor: 'Auditor',
    };
    const etiquetas = usuario.roles
      .map((r) => roleLabels[r.nombre] || r.nombre)
      .filter(Boolean);
    return etiquetas.length ? etiquetas.join(', ') : 'Usuario';
  };

  const obtenerRolAsignado = (id?: string) => {
    if (!id) return null;
    const u = teamMembers.find((m) => m.id === id);
    return u ? obtenerEtiquetaRoles(u) : null;
  };

  const opcionesAsignacion = useMemo(() => {
    const map = new Map<string, { id: string; label: string; roleLabel: string }>();

    teamMembers.forEach((u) => {
      const nombre = `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email;
      map.set(u.id, {
        id: u.id,
        label: nombre,
        roleLabel: obtenerEtiquetaRoles(u),
      });
    });

    tareas.forEach((t) => {
      if (!t.assignedTo) return;
      if (!map.has(t.assignedTo)) {
        map.set(t.assignedTo, {
          id: t.assignedTo,
          label: obtenerEtiquetaUsuario(t.assignedTo, t.assignedToName),
          roleLabel: 'Rol no definido',
        });
      }
    });

    return Array.from(map.values());
  }, [teamMembers, tareas]);

  const obtenerIniciales = (texto?: string | null) => {
    if (!texto) return '??';
    const partes = texto.trim().split(' ').filter(Boolean);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  };
  const tareasPorAsignado = useMemo(() => {
    const map: Record<string, Task[]> = {};
    // inicializar con cada miembro del equipo
    teamMembers.forEach((m) => {
      map[m.id] = [];
    });
    map['__unassigned__'] = [];

    tareasFiltradas.forEach((t) => {
      const key = t.assignedTo || '__unassigned__';
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });

    return map;
  }, [tareasFiltradas, teamMembers]);

  const columnasAsignados = useMemo(() => {
    const conocidos = new Set(teamMembers.map((m) => m.id));
    const extras: User[] = [];

    tareasFiltradas.forEach((t) => {
      if (t.assignedTo && !conocidos.has(t.assignedTo)) {
        conocidos.add(t.assignedTo);
        extras.push({
          id: t.assignedTo,
          first_name: '',
          last_name: '',
          email: obtenerEtiquetaUsuario(t.assignedTo, t.assignedToName || ''),
        } as User);
      }
    });

    return [...teamMembers, ...extras];
  }, [teamMembers, tareasFiltradas]);

  const handleDragStart = (e: React.DragEvent, tareaId: string) => {
    e.dataTransfer.setData('text/plain', tareaId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = async (e: React.DragEvent, nuevoAssignedTo: string | null) => {
    e.preventDefault();
    const tareaId = e.dataTransfer.getData('text/plain');
    if (!tareaId) return;

    const anterior = tareas.find((t) => t.id === tareaId);
    const anteriorAssigned = anterior?.assignedTo || null;

    // optimista UI
    establecerTareas((prev) => prev.map((t) => (t.id === tareaId ? { ...t, assignedTo: nuevoAssignedTo || '' } : t)));

    try {
      await serviciosAPI.tareas.actualizarTarea(tareaId, { assignedTo: nuevoAssignedTo || '' });
      // actualizar historial local
      establecerHistorialTareas((prev) => {
        const entry = { from: anteriorAssigned, to: nuevoAssignedTo, date: new Date().toISOString() };
        const arr = prev[tareaId] ? [...prev[tareaId], entry] : [entry];
        return { ...prev, [tareaId]: arr };
      });
      toast.success('Tarea reasignada correctamente');
    } catch (err) {
      // revertir en caso de error
      establecerTareas((prev) => prev.map((t) => (t.id === tareaId ? { ...t, assignedTo: anteriorAssigned || '' } : t)));
      console.error('Error al reasignar tarea:', err);
      toast.error('Error al reasignar la tarea');
    }
  };

  const allowDrop = (e: React.DragEvent) => e.preventDefault();

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando tareas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Tareas del Equipo</h2>
          <p className="text-slate-500 dark:text-slate-400">Gestiona y asigna tareas a tu equipo</p>
        </div>
        <Button size="sm" className="gap-2" onClick={abrirModalNueva}>
          <Plus size={16} /> Nueva Tarea
        </Button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[
          { label: 'Total Tareas', value: estadisticas.total, icon: CheckCircle, color: 'from-slate-500 to-slate-600' },
          { label: 'Pendientes', value: estadisticas.pendientes, icon: Clock, color: 'from-orange-500 to-orange-600' },
          { label: 'En Progreso', value: estadisticas.enProgreso, icon: AlertCircle, color: 'from-blue-500 to-blue-600' },
          { label: 'Completadas', value: estadisticas.completadas, icon: CheckCircle, color: 'from-green-500 to-green-600' },
        ].map((stat) => (
          <Card key={stat.label} className="relative overflow-hidden hover:shadow-lg transition-shadow duration-200">
            <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${stat.color} opacity-10 rounded-full -mr-16 -mt-16`}></div>
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.color}`}>
                  <stat.icon size={24} className="text-white" />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                {stat.value}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Barra de búsqueda y filtros */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Buscar tareas..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={filtroEstado === 'todas' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('todas')}
            >
              Todas
            </Button>
            <Button
              variant={filtroEstado === 'pendiente' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('pendiente')}
            >
              Pendientes
            </Button>
            <Button
              variant={filtroEstado === 'en_progreso' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('en_progreso')}
            >
              En Progreso
            </Button>
            <Button
              variant={filtroEstado === 'completada' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroEstado('completada')}
            >
              Completadas
            </Button>
          </div>
        </div>
      </Card>

      {/* Lista de Tareas (columnas por miembro) */}
      <div className="flex gap-4 overflow-x-auto py-2">
        {[...columnasAsignados, { id: '__unassigned__', first_name: 'Sin', last_name: 'asignar', email: '' } as any].map((member) => {
          const key = member.id || '__unassigned__';
          const tareasDeMiembro = tareasPorAsignado[key] || [];
          return (
            <div
              key={key}
              onDragOver={allowDrop}
              onDrop={(e) => handleDrop(e, key === '__unassigned__' ? null : key)}
              className="min-w-[320px] max-w-sm bg-slate-100/50 dark:bg-slate-800/40 rounded-xl p-4 border border-slate-200/60 dark:border-slate-700/50 flex flex-col h-fit transition-colors"
            >
              <div className="flex items-center justify-between mb-4 px-1">
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">
                  {key === '__unassigned__'
                    ? 'Sin asignar'
                    : obtenerEtiquetaUsuario(
                        key,
                        `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.email
                      )}
                </h4>
                <span className="text-xs font-medium px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-full">
                  {tareasDeMiembro.length}
                </span>
              </div>
              <div className="space-y-3 min-h-[50px]">
                {tareasDeMiembro.map((tarea) => (
                  <Card
                    key={tarea.id}
                    className="hover:shadow-md transition-shadow"
                  >
                    <div className="flex flex-col gap-3" draggable onDragStart={(e: React.DragEvent<HTMLDivElement>) => handleDragStart(e, tarea.id)}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{tarea.title}</h3>
                            {(tarea as any).proyecto_data && (
                              <span className="text-xs font-medium text-brand-600 dark:text-brand-400">
                                Proy: {(tarea as any).proyecto_data.nombre}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 text-xs rounded-full ${obtenerColorPrioridad(tarea.priority)}`}>
                              {tarea.priority?.charAt(0).toUpperCase() + (tarea.priority?.slice(1) || '')}
                            </span>
                            <span className={`px-2 py-1 text-xs rounded-full ${obtenerColorEstado(tarea.status)}`}>
                              {tarea.status === 'In Progress'
                                ? 'En Progreso'
                                : tarea.status === 'Pending'
                                ? 'Pendiente'
                                : tarea.status === 'Completed'
                                ? 'Completada'
                                : tarea.status}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">{tarea.description}</p>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200">
                              {obtenerIniciales(obtenerEtiquetaUsuario(tarea.assignedTo, tarea.assignedToName || obtenerNombreAsignado(tarea.assignedTo)))}
                            </div>
                            <span>
                              Responsable: {obtenerEtiquetaUsuario(tarea.assignedTo, tarea.assignedToName || obtenerNombreAsignado(tarea.assignedTo))}
                              {obtenerRolAsignado(tarea.assignedTo) ? ` (${obtenerRolAsignado(tarea.assignedTo)})` : ''}
                            </span>
                          </div>
                          {tarea.dueDate && (
                            <div className="flex items-center gap-1">
                              <Calendar size={14} />
                              <span>Vence: {new Date(tarea.dueDate).toLocaleDateString('es-EC')}</span>
                            </div>
                          )}
                        </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/40 dark:border-slate-700/40">
                        {tarea.status !== 'Completed' && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() => completarTarea(tarea.id)}
                          >
                            <CheckCircle size={16} /> Completar
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={() => abrirEditar(tarea)}
                        >
                          Editar
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
                {tareasDeMiembro.length === 0 && (
                  <div className="text-sm text-slate-400">Sin tareas</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {tareasFiltradas.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <CheckCircle size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-400">No se encontraron tareas</p>
          </div>
        </Card>
      )}

      {/* Modal de Nueva Tarea */}
      <Modal isOpen={modalAbierto} onClose={() => establecerModalAbierto(false)} title={tareaSeleccionada ? 'Editar Tarea' : 'Nueva Tarea'}>
        <div className="space-y-4">
          <Input
            label="Título"
            value={formulario.title}
            onChange={(e) => manejarCambioFormulario('title', e.target.value)}
            placeholder="Nombre de la tarea"
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Descripción
            </label>
            <textarea
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              rows={4}
              value={formulario.description}
              onChange={(e) => manejarCambioFormulario('description', e.target.value)}
              placeholder="Descripción de la tarea"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Asignar a</label>
            <select
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={formulario.assignedTo}
              onChange={(e) => manejarCambioFormulario('assignedTo', e.target.value)}
            >
              <option value="">-- Sin asignar --</option>
              {miembrosFiltrados.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombres} {u.apellidos} — {u.cargo || 'Empleado'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Proyecto (Opcional)</label>
            <select
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={formulario.proyectoId}
              onChange={(e) => manejarCambioFormulario('proyectoId', e.target.value)}
            >
              <option value="">-- Sin proyecto --</option>
              {proyectos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Fecha de vencimiento"
            type="date"
            value={formulario.dueDate}
            onChange={(e) => manejarCambioFormulario('dueDate', e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Prioridad
            </label>
            <select
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={formulario.priority}
              onChange={(e) => manejarCambioFormulario('priority', e.target.value)}
            >
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>

          {tareaSeleccionada && historialTareas[tareaSeleccionada.id] && (
            <div className="bg-slate-50/5 p-3 rounded">
              <p className="text-sm font-medium mb-2">Historial de reasignaciones</p>
              <ul className="text-sm space-y-1">
                {historialTareas[tareaSeleccionada.id].map((h: any, idx: number) => (
                  <li key={idx} className="text-slate-400">
                    {new Date(h.date).toLocaleString()} — {h.from || 'Sin asignar'} → {h.to || 'Sin asignar'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => establecerModalAbierto(false)}>
              Cancelar
            </Button>
            <Button onClick={guardarTarea}>{tareaSeleccionada ? 'Guardar cambios' : 'Crear Tarea'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TareasPage;
