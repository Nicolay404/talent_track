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
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [proyectos, setProyectos] = useState<any[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroEstado, establecerFiltroEstado] = useState<'todas' | 'pendiente' | 'en_progreso' | 'completada'>('todas');
  const [filtroProyecto, establecerFiltroProyecto] = useState<string>(projectParam || 'todos');
  const [filtroMiembro, setFiltroMiembro] = useState<string>('todos');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [tareaSeleccionada, establecerTareaSeleccionada] = useState<Task | null>(null);

  // Filtrado base (proyecto, búsqueda, estado) para contadores de miembros
  const tareasBase = useMemo(() => {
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
        const e = (filtroEstado as string).toLowerCase();
        if (e === 'pendiente') return s === 'pendiente' || s === 'Pending';
        if (e === 'en_progreso') return s === 'en_progreso' || s === 'In Progress';
        if (e === 'completada') return s === 'completada' || s === 'Completed';
        return s === filtroEstado;
      });
    }

    if (filtroProyecto !== 'todos') {
      resultado = resultado.filter((tarea: any) => tarea.proyecto === filtroProyecto);
    }

    return resultado;
  }, [tareas, busqueda, filtroEstado, filtroProyecto]);

  // Filtrado final (incluyendo el miembro seleccionado) para el Kanban y Stats
  const tareasFiltradas = useMemo(() => {
    if (filtroMiembro === 'todos') return tareasBase;
    
    return tareasBase.filter((tarea: any) => {
      if (filtroMiembro === 'unassigned') return !tarea.assignedTo;
      return tarea.assignedTo === filtroMiembro;
    });
  }, [tareasBase, filtroMiembro]);
  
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
      await serviciosAPI.tareas.actualizarTarea(id, { status: 'completada' });
      toast.success('Tarea completada');
      cargarTareas();
    } catch (error) {
      console.error('Error al completar tarea:', error);
      toast.error('Error al completar la tarea');
    }
  };

  const estadisticas = useMemo(() => {
    const total = tareasFiltradas.length;
    const pendientes = tareasFiltradas.filter((t) => {
      const s = t.status?.toLowerCase();
      return s === 'pendiente' || s === 'pending';
    }).length;
    const enProgreso = tareasFiltradas.filter((t) => {
      const s = t.status?.toLowerCase();
      return s === 'en_progreso' || s === 'in progress';
    }).length;
    const completadas = tareasFiltradas.filter((t) => {
      const s = t.status?.toLowerCase();
      return s === 'completada' || s === 'completed';
    }).length;

    return { pendientes, enProgreso, completadas, total };
  }, [tareasFiltradas]);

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
        <div className="flex gap-3">
          <Button variant="outline" size="lg" className="rounded-xl gap-2 h-12" onClick={cargarTareas}>
            <Clock size={18} /> Sincronizar
          </Button>
          <Button size="lg" className="rounded-xl shadow-lg shadow-brand-500/20 gap-2 px-6 h-12" onClick={abrirModalNueva}>
            <Plus size={20} /> Nueva Tarea
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Tareas', value: estadisticas.total, icon: CheckCircle, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
          { label: 'Pendientes', value: estadisticas.pendientes, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
          { label: 'En Progreso', value: estadisticas.enProgreso, icon: AlertCircle, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Completadas', value: estadisticas.completadas, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50 shadow-sm hover:shadow-md transition-all duration-300 group">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">{stat.label}</p>
                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-1 leading-none">
                  {stat.value}
                </h3>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Selector de Miembros (Horizontal) */}
      <div className="flex flex-col gap-4">
        <div className="bg-white dark:bg-slate-800 p-2 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm flex items-center gap-2 overflow-x-auto scrollbar-hide">
          <div className="flex-shrink-0 px-3 border-r border-slate-100 dark:border-slate-700 mr-2">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Miembros</span>
          </div>
          
          <button
            onClick={() => setFiltroMiembro('todos')}
            className={`flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
              filtroMiembro === 'todos'
                ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-500/20'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-transparent hover:border-slate-200'
            }`}
          >
            <UserIcon size={14} />
            <span>Todos</span>
            <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[9px] ${filtroMiembro === 'todos' ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-700'}`}>
              {tareasBase.length}
            </span>
          </button>

          {teamMembers.map((m) => (
            <button
              key={m.id}
              onClick={() => setFiltroMiembro(m.id)}
              className={`flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                filtroMiembro === m.id
                  ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-500/20'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-transparent hover:border-slate-200'
              }`}
            >
              <div className="h-5 w-5 rounded-full bg-white/20 flex items-center justify-center text-[9px] font-black">
                {obtenerIniciales(`${m.nombres} ${m.apellidos}`)}
              </div>
              <span className="max-w-[100px] truncate">{m.nombres}</span>
              <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[9px] ${filtroMiembro === m.id ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-700'}`}>
                {tareasBase.filter(t => t.assignedTo === m.id).length}
              </span>
            </button>
          ))}

          <button
            onClick={() => setFiltroMiembro('unassigned')}
            className={`flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
              filtroMiembro === 'unassigned'
                ? 'bg-brand-600 text-white border-brand-600 shadow-lg shadow-brand-500/20'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-transparent hover:border-slate-200'
            }`}
          >
            <div className="h-5 w-5 rounded-full border border-dashed border-current flex items-center justify-center text-[9px]">?</div>
            <span>Sin Asignar</span>
            <span className={`ml-1 px-1.5 py-0.5 rounded-md text-[9px] ${filtroMiembro === 'unassigned' ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-700'}`}>
               {tareasBase.filter(t => !t.assignedTo).length}
            </span>
          </button>
        </div>

        {/* Filtros de Búsqueda y Proyecto */}
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm">
          <div className="w-full lg:w-1/3 relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Buscar en el equipo..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 transition-all font-medium"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative min-w-[180px]">
              <Folder className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 appearance-none font-bold"
                value={filtroProyecto}
                onChange={(e) => establecerFiltroProyecto(e.target.value)}
              >
                <option value="todos">Todos los proyectos</option>
                {proyectos.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>

            <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-50 dark:border-slate-800">
                {[
                  { id: 'todas', label: 'Todas' },
                  { id: 'pendiente', label: 'Pend.' },
                  { id: 'en_progreso', label: 'Curso' },
                  { id: 'completada', label: 'Listas' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => establecerFiltroEstado(f.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all whitespace-nowrap ${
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
        </div>

        {/* Kanban / Grid */}
        <div className="flex gap-4 overflow-x-auto pb-4 pt-2 scrollbar-hide h-[calc(100vh-380px)] min-h-[500px]">
          {(filtroMiembro === 'todos' 
            ? [...columnasAsignados, { id: '__unassigned__', nombres: 'Sin', apellidos: 'asignar' } as any] 
            : filtroMiembro === 'unassigned'
              ? [{ id: '__unassigned__', nombres: 'Sin', apellidos: 'asignar' } as any]
              : [teamMembers.find(m => m.id === filtroMiembro) || { id: filtroMiembro, nombres: 'Miembro', apellidos: '' }]
          ).map((member) => {
            const key = member.id || '__unassigned__';
            const tareasDeMiembro = tareasPorAsignado[key] || [];
            return (
              <div
                key={key}
                onDragOver={allowDrop}
                onDrop={(e) => handleDrop(e, key === '__unassigned__' ? null : key)}
                className="w-[280px] flex flex-col h-full shrink-0"
              >
                {/* Header de Columna */}
                <div className="flex items-center justify-between mb-3 px-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                     <div className="h-6 w-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0 font-bold text-[8px] text-slate-500">
                        {obtenerIniciales(`${member.nombres} ${member.apellidos}`)}
                     </div>
                     <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 truncate uppercase tracking-tight">
                        {key === '__unassigned__' ? 'Sin asignar' : member.nombres}
                    </h4>
                  </div>
                  <span className="text-[9px] font-black px-1.5 py-0.5 bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 rounded-lg">
                    {tareasDeMiembro.length}
                  </span>
                </div>

                {/* Contenedor de Cards */}
                <div className="flex-1 bg-slate-50/50 dark:bg-slate-900/40 rounded-2xl p-2 border border-slate-100 dark:border-slate-800/50 overflow-y-auto space-y-3 hover:bg-slate-100/50 dark:hover:bg-slate-900/60 transition-colors">
                  {tareasDeMiembro.map((tarea) => (
                    <Card
                      key={tarea.id}
                      className={`group cursor-grab active:cursor-grabbing p-0 bg-white dark:bg-slate-800 border-none shadow-sm hover:shadow-md transition-all duration-300 border-l-4 ${obtenerBorderPrioridad(tarea.priority)}`}
                    >
                      <div
                        className="p-3 space-y-2"
                        draggable
                        onDragStart={(e) => handleDragStart(e, tarea.id)}
                      >
                        <div className="flex justify-between items-start gap-1">
                           <span className={`px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest rounded border ${obtenerColorPrioridad(tarea.priority)}`}>
                             {tarea.priority}
                           </span>
                           <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => abrirEditar(tarea)} className="p-0.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-400">
                                 <Plus size={12} className="rotate-45" />
                              </button>
                           </div>
                        </div>
                        
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight line-clamp-2">{tarea.title}</h4>
                        
                        {(tarea as any).proyecto_data && (
                           <p className="text-[9px] font-bold text-brand-600 dark:text-brand-400 truncate opacity-70">
                              {(tarea as any).proyecto_data.nombre}
                           </p>
                        )}

                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-50 dark:border-slate-700/50">
                           <div className="flex items-center gap-1 text-slate-400">
                              <Calendar size={10} />
                              <span className="text-[8px] font-bold">
                                 {new Date(tarea.dueDate).toLocaleDateString('es-EC', { day: '2-digit', month: 'short' })}
                              </span>
                           </div>
                           <span className={`h-1.5 w-1.5 rounded-full ${tarea.status === 'completada' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                        </div>
                      </div>
                    </Card>
                  ))}
                  {tareasDeMiembro.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-8 opacity-20">
                      <UserIcon size={24} className="text-slate-400 mb-1" />
                      <p className="text-[8px] font-black uppercase tracking-widest">Vacio</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {tareasFiltradas.length === 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 focus:outline-none transition-all">
            <Search size={48} className="mx-auto text-slate-200 mb-4" />
            <p className="text-slate-400 font-bold">No se encontraron tareas con estos criterios</p>
          </div>
        )}
      </div>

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
