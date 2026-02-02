import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, CheckCircle, Clock, AlertCircle, User as UserIcon, Calendar, Folder } from 'lucide-react';
import { toast } from 'react-toastify';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { serviciosAPI } from '../../services/serviciosAPI';
import { Task, User } from '../../types';

const TareasPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const projectParam = searchParams.get('proyectoId');

  const [tareas, establecerTareas] = useState<Task[]>([]);
  const [tareasFiltradas, establecerTareasFiltradas] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [proyectos, setProyectos] = useState<any[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroEstado, establecerFiltroEstado] = useState<'todas' | 'pendiente' | 'en_progreso' | 'completada'>('todas');
  const [filtroProyecto, establecerFiltroProyecto] = useState<string>(projectParam || 'todos');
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
  }, [tareas, busqueda, filtroEstado, filtroProyecto]);

  const cargarTareas = useCallback(async () => {
    try {
      establecerCargando(true);
      
      // 1. Obtener mi perfil para saber mi ID de empleado (Manager)
      const miPerfil = await serviciosAPI.empleados.obtenerMiPerfil();
      
      // 2. Cargar datos en paralelo
      const [datosTareas, datosProyectos, subordinados] = await Promise.all([
        serviciosAPI.tareas.getMyTeamTasks(),
        serviciosAPI.proyectos.listar(), // Usar listar que es el estándar en ProyectosPage
        serviciosAPI.tareas.getMySubordinates(),
      ]);
      
      establecerTareas(datosTareas);
      setProyectos(datosProyectos);
      setTeamMembers(subordinados);
      
      // Si hay un proyecto en la URL, asegurarnos de que el select lo refleje
      if (projectParam) {
        establecerFiltroProyecto(projectParam);
      }
      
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
      resultado = resultado.filter((tarea) => {
        const s = tarea.status;
        if (filtroEstado === 'pendiente') return s === 'pendiente' || s === 'Pending';
        if (filtroEstado === 'en_progreso') return s === 'en_progreso' || s === 'In Progress';
        if (filtroEstado === 'completada') return s === 'completada' || s === 'Completed';
        return s === filtroEstado;
      });
    }

    if (filtroProyecto !== 'todos') {
      resultado = resultado.filter((tarea: any) => tarea.proyecto === filtroProyecto);
    }

    establecerTareasFiltradas(resultado);
  };

  const abrirModalNueva = () => {
    establecerTareaSeleccionada(null);
    establecerFormulario({
      title: '',
      description: '',
      assignedTo: '',
      proyectoId: filtroProyecto !== 'todos' ? filtroProyecto : '',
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
    const pendientes = tareas.filter((t) => t.status === 'pendiente' || t.status === 'Pending').length;
    const enProgreso = tareas.filter((t) => t.status === 'en_progreso' || t.status === 'In Progress').length;
    const completadas = tareas.filter((t) => t.status === 'completada' || t.status === 'Completed').length;

    return { pendientes, enProgreso, completadas, total: tareas.length };
  };

  const estadisticas = calcularEstadisticas();

  const obtenerColorPrioridad = (prioridad?: string) => {
    switch (prioridad) {
      case 'alta':
      case 'High':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 border-rose-200 dark:border-rose-800';
      case 'media':
      case 'Medium':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      case 'baja':
      case 'Low':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400 border-slate-200 dark:border-slate-800';
    }
  };

  const obtenerBorderPrioridad = (prioridad?: string) => {
    switch (prioridad) {
      case 'alta':
      case 'High':
        return 'border-l-rose-500';
      case 'media':
      case 'Medium':
        return 'border-l-amber-500';
      case 'baja':
      case 'Low':
        return 'border-l-emerald-500';
      default:
        return 'border-l-slate-400';
    }
  };

  const obtenerColorEstado = (estado?: string) => {
    switch (estado) {
      case 'completada':
      case 'Completed':
        return 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400';
      case 'en_progreso':
      case 'In Progress':
        return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400';
      case 'pendiente':
      case 'Pending':
        return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400';
    }
  };

  const obtenerNombreAsignado = (id?: string) => {
    if (!id) return null;
    const u = teamMembers.find((m) => m.id === id);
    if (u) return `${u.nombres || u.first_name || ''} ${u.apellidos || u.last_name || ''}`.trim() || u.email;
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
      const nombre = `${u.nombres || u.first_name || ''} ${u.apellidos || u.last_name || ''}`.trim() || u.email;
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
          nombres: '',
          apellidos: '',
          first_name: '',
          last_name: '',
          email: obtenerEtiquetaUsuario(t.assignedTo, t.assignedToName || ''),
        } as any);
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Gestión de Tareas</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Panel de control y seguimiento de equipo</p>
        </div>
        <Button size="lg" className="rounded-xl shadow-lg shadow-brand-500/20 gap-2 px-6" onClick={abrirModalNueva}>
          <Plus size={20} /> Nueva Tarea
        </Button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Total Tareas', value: estadisticas.total, icon: CheckCircle, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
          { label: 'Pendientes', value: estadisticas.pendientes, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
          { label: 'En Progreso', value: estadisticas.enProgreso, icon: AlertCircle, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Completadas', value: estadisticas.completadas, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-100 dark:border-slate-700/50 shadow-sm hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-xl ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon size={22} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                  {stat.value}
                </h3>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Barra de búsqueda y filtros */}
      <div className="flex flex-col lg:flex-row gap-4 items-center justify-between bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
        <div className="w-full lg:w-1/3 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Buscar tareas en el equipo..."
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 transition-all"
            value={busqueda}
            onChange={(e) => establecerBusqueda(e.target.value)}
          />
        </div>

        {/* Filtro de Proyecto */}
        <div className="w-full lg:w-1/4 relative">
          <Folder className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
          <select
            className="w-full pl-11 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 appearance-none transition-all cursor-pointer"
            value={filtroProyecto}
            onChange={(e) => establecerFiltroProyecto(e.target.value)}
          >
            <option value="todos">Todos los proyectos</option>
            {proyectos.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </div>

        <div className="flex bg-slate-50 dark:bg-slate-900 p-1 rounded-xl w-full lg:w-auto overflow-x-auto">
          {[
            { id: 'todas', label: 'Todas' },
            { id: 'pendiente', label: 'Pendientes' },
            { id: 'en_progreso', label: 'En Curso' },
            { id: 'completada', label: 'Completas' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => establecerFiltroEstado(f.id as any)}
              className={`px-6 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                filtroEstado === f.id
                  ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Tareas (columnas por miembro) */}
      <div className="flex gap-6 overflow-x-auto pb-8 pt-2 scrollbar-hide">
        {[...columnasAsignados, { id: '__unassigned__', nombres: 'Sin', apellidos: 'asignar', email: '' } as any].map((member) => {
          const key = member.id || '__unassigned__';
          const tareasDeMiembro = tareasPorAsignado[key] || [];
          return (
            <div
              key={key}
              onDragOver={allowDrop}
              onDrop={(e) => handleDrop(e, key === '__unassigned__' ? null : key)}
              className="min-w-[320px] max-w-[320px] flex flex-col h-[calc(100vh-400px)] min-h-[500px]"
            >
              {/* Header de Columna */}
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2 overflow-hidden">
                   <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                      <UserIcon size={16} className="text-slate-500" />
                   </div>
                   <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                    {key === '__unassigned__'
                      ? 'Sin asignar'
                      : obtenerEtiquetaUsuario(
                          key,
                          `${member.nombres || member.first_name || ''} ${member.apellidos || member.last_name || ''}`.trim() || member.email
                        )}
                  </h4>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-400 rounded-lg shadow-sm">
                  {tareasDeMiembro.length}
                </span>
              </div>

              {/* Contenedor de Cards */}
              <div className="flex-1 bg-slate-100/40 dark:bg-slate-900/40 rounded-2xl p-3 border border-slate-200/50 dark:border-slate-800/50 overflow-y-auto space-y-4 hover:bg-slate-100/60 dark:hover:bg-slate-900/60 transition-colors duration-300">
                {tareasDeMiembro.map((tarea) => (
                  <Card
                    key={tarea.id}
                    className={`group relative border-l-4 ${obtenerBorderPrioridad(tarea.priority)} hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-grab active:cursor-grabbing p-0 overflow-hidden bg-white dark:bg-slate-800`}
                  >
                    <div 
                      className="p-4 flex flex-col gap-3" 
                      draggable 
                      onDragStart={(e: React.DragEvent<HTMLDivElement>) => handleDragStart(e, tarea.id)}
                    >
                      {/* Badge y Tags */}
                      <div className="flex items-center justify-between gap-2">
                          <span className={`px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-md border ${obtenerColorPrioridad(tarea.priority)}`}>
                            {tarea.priority}
                          </span>
                          <span className={`px-2 py-0.5 text-[10px] font-medium rounded-md ${obtenerColorEstado(tarea.status)}`}>
                            {tarea.status === 'In Progress' || tarea.status === 'en_progreso'
                              ? 'En Curso'
                              : tarea.status === 'Pending' || tarea.status === 'pendiente'
                              ? 'Pendiente'
                              : tarea.status === 'Completed' || tarea.status === 'completada'
                              ? 'Listo'
                              : tarea.status}
                          </span>
                      </div>

                      {/* Título y Proyecto */}
                      <div>
                        <h3 className="text-md font-bold text-slate-900 dark:text-white leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                          {tarea.title}
                        </h3>
                        {(tarea as any).proyecto_data && (
                          <div className="mt-1 flex items-center gap-1.5 opacity-70">
                            <div className="w-1 h-1 rounded-full bg-brand-500"></div>
                            <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-400">
                              {(tarea as any).proyecto_data.nombre}
                            </span>
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {tarea.description}
                      </p>

                      {/* Footer de Card */}
                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700/50 mt-1">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Calendar size={12} className={new Date(tarea.dueDate) < new Date() && tarea.status !== 'completada' ? 'text-rose-500' : ''} />
                          <span className={`text-[10px] font-medium ${new Date(tarea.dueDate) < new Date() && tarea.status !== 'completada' ? 'text-rose-500' : ''}`}>
                            {new Date(tarea.dueDate).toLocaleDateString('es-EC', { day: '2-digit', month: 'short' })}
                          </span>
                        </div>
                        
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 rounded-full hover:bg-brand-50 dark:hover:bg-brand-900/20 text-brand-600"
                              onClick={() => abrirEditar(tarea)}
                              title="Editar"
                            >
                              <Plus size={14} className="rotate-45" /> 
                            </Button>
                            {tarea.status !== 'completada' && tarea.status !== 'Completed' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 rounded-full hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600"
                                onClick={() => completarTarea(tarea.id)}
                                title="Completar"
                              >
                                <CheckCircle size={14} />
                              </Button>
                            )}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
                {tareasDeMiembro.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-10 opacity-40 grayscale">
                    <div className="w-12 h-12 rounded-2xl border-2 border-dashed border-slate-400 flex items-center justify-center mb-2">
                       <Plus size={20} className="text-slate-400" />
                    </div>
                    <p className="text-[11px] font-medium text-slate-400">Sin tareas asignadas</p>
                  </div>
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
