import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, CheckCircle, Clock, AlertCircle, User as UserIcon, Calendar } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { serviciosAPI } from '../../services/serviciosAPI';
import { Task, User } from '../../types';

const TareasPage: React.FC = () => {
  const [tareas, establecerTareas] = useState<Task[]>([]);
  const [tareasFiltradas, establecerTareasFiltradas] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroEstado, establecerFiltroEstado] = useState<'todas' | 'pendiente' | 'en_progreso' | 'completada'>('todas');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [tareaSeleccionada, establecerTareaSeleccionada] = useState<Task | null>(null);
  
  type FormState = {
    title: string;
    description: string;
    assignedTo: string;
    dueDate: string;
    priority: 'baja' | 'media' | 'alta';
  };

  const [formulario, establecerFormulario] = useState<FormState>({
    title: '',
    description: '',
    assignedTo: '',
    dueDate: '',
    priority: 'media',
  });

  

  useEffect(() => {
    filtrarTareas();
  }, [tareas, busqueda, filtroEstado]);

  const cargarTareas = useCallback(async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.tareas.listarTareas();
      establecerTareas(datos);
      // Cargar miembros del equipo (filtrado por rol empleado)
      try {
        const usuarios = (await serviciosAPI.usuarios.listarUsuarios()) as User[];
        const equipo = usuarios.filter((u) => u.roles?.some((r: any) => r.nombre === 'empleado'));
        setTeamMembers(equipo);
      } catch (e) {
        console.warn('No se pudieron cargar miembros del equipo:', e);
      }
    } catch (error) {
      console.error('Error al cargar tareas:', error);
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
      const estadoMapeo: Record<string, string> = { 'pendiente': 'Pending', 'en_progreso': 'In Progress', 'completada': 'Completed' };
      resultado = resultado.filter((tarea) => tarea.status === estadoMapeo[filtroEstado]);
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
      dueDate: tarea.dueDate ? tarea.dueDate.split('T')[0] : '',
      priority: tarea.priority === 'High' ? 'alta' : tarea.priority === 'Medium' ? 'media' : 'baja',
    });
    establecerModalAbierto(true);
  };

  const manejarCambioFormulario = (campo: keyof FormState, valor: FormState[keyof FormState]) => {
    establecerFormulario((prev) => ({ ...prev, [campo]: valor } as FormState));
  };

  const guardarTarea = async () => {
    try {
      const prioridadMapeo: Record<string, string> = { 'baja': 'Low', 'media': 'Medium', 'alta': 'High' };
      // Convertir fecha DD/MM/YYYY a YYYY-MM-DD si es necesario
      let dueDate = formulario.dueDate;
      if (dueDate && dueDate.includes('/')) {
        const partes = dueDate.split('/');
        if (partes.length === 3) {
          dueDate = `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`;
        }
      }
      const payload = {
        ...formulario,
        dueDate,
        priority: prioridadMapeo[formulario.priority] as 'Low' | 'Medium' | 'High'
      };
      if (tareaSeleccionada) {
        await serviciosAPI.tareas.actualizarTarea(tareaSeleccionada.id, payload);
      } else {
        await serviciosAPI.tareas.crearTarea(payload);
      }
      establecerModalAbierto(false);
      establecerTareaSeleccionada(null);
      cargarTareas();
    } catch (error) {
      console.error('Error al guardar tarea:', error);
      alert('Error al guardar la tarea');
    }
  };

  const completarTarea = async (id: string) => {
    try {
      await serviciosAPI.tareas.completarTarea(id);
      cargarTareas();
    } catch (error) {
      console.error('Error al completar tarea:', error);
      alert('Error al completar la tarea');
    }
  };

  const calcularEstadisticas = () => {
    const pendientes = tareas.filter((t) => t.status === 'Pending').length;
    const enProgreso = tareas.filter((t) => t.status === 'In Progress').length;
    const completadas = tareas.filter((t) => t.status === 'Completed').length;

    return { pendientes, enProgreso, completadas, total: tareas.length };
  };

  const estadisticas = calcularEstadisticas();

  const obtenerColorPrioridad = (prioridad?: string) => {
    switch (prioridad) {
      case 'High':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'Low':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400';
    }
  };

  const obtenerColorEstado = (estado?: string) => {
    switch (estado) {
      case 'Completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-slate-500 to-slate-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-100 text-sm mb-1">Total Tareas</p>
              <h3 className="text-3xl font-bold">{estadisticas.total}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <CheckCircle size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm mb-1">Pendientes</p>
              <h3 className="text-3xl font-bold">{estadisticas.pendientes}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Clock size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">En Progreso</p>
              <h3 className="text-3xl font-bold">{estadisticas.enProgreso}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <AlertCircle size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Completadas</p>
              <h3 className="text-3xl font-bold">{estadisticas.completadas}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <CheckCircle size={24} />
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

      {/* Lista de Tareas */}
      <div className="grid grid-cols-1 gap-4">
        {tareasFiltradas.map((tarea) => (
          <Card key={tarea.id} className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{tarea.title}</h3>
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
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">{tarea.description}</p>
                <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                  {tarea.assignedTo && (
                      <div className="flex items-center gap-1">
                        <UserIcon size={14} />
                        <span>
                          Asignado a: {tarea.assignedToName || obtenerNombreAsignado(tarea.assignedTo) || `Usuario ${tarea.assignedTo}`}
                        </span>
                      </div>
                    )}
                  {tarea.dueDate && (
                    <div className="flex items-center gap-1">
                      <Calendar size={14} />
                      <span>Vence: {new Date(tarea.dueDate).toLocaleDateString('es-EC')}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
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
              {teamMembers.map((u) => (
                <option key={u.id} value={u.id}>
                  {`${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email}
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
