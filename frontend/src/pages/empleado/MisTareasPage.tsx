import React, { useState, useEffect } from 'react';
import { CheckSquare, Clock, AlertCircle, Calendar } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { serviciosAPI } from '../../services/serviciosAPI';
import { useAuth } from '../../hooks/useAuth';
import { Task } from '../../types';

const MisTareasPage: React.FC = () => {
  const { usuario } = useAuth();
  const [tareas, establecerTareas] = useState<Task[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [filtroEstado, establecerFiltroEstado] = useState<string>('todas');
  const [busqueda, establecerBusqueda] = useState('');

  useEffect(() => {
    if (usuario) {
      cargarTareas();
    }
  }, [usuario]);

  const cargarTareas = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.tareas.listarTareas();
      // Filtrar solo tareas asignadas al usuario actual
      const misTareas = datos.filter(t => t.assignedTo === usuario?.id);
      establecerTareas(misTareas);
    } catch (error) {
      console.error('Error al cargar tareas:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const calcularEstadisticas = () => {
    const total = tareas.length;
    const pendientes = tareas.filter(t => t.status === 'Pending').length;
    const enProgreso = tareas.filter(t => t.status === 'In Progress').length;
    const completadas = tareas.filter(t => t.status === 'Completed').length;

    return { total, pendientes, enProgreso, completadas };
  };

  const estadisticas = calcularEstadisticas();

  const tareasFiltradas = tareas.filter(tarea => {
    const estadoMapeo: Record<string, string> = { 'pendiente': 'Pending', 'en_progreso': 'In Progress', 'completada': 'Completed' };
    const cumpleFiltroEstado = filtroEstado === 'todas' || tarea.status === estadoMapeo[filtroEstado];
    const cumpleBusqueda = tarea.title.toLowerCase().includes(busqueda.toLowerCase()) ||
                           tarea.description.toLowerCase().includes(busqueda.toLowerCase());
    return cumpleFiltroEstado && cumpleBusqueda;
  });

  const completarTarea = async (id: string) => {
    try {
      await serviciosAPI.tareas.completarTarea(id);
      cargarTareas();
    } catch (error) {
      console.error('Error al completar tarea:', error);
    }
  };

  const iniciarTarea = async (id: string) => {
    try {
      await serviciosAPI.tareas.iniciarTarea(id);
      cargarTareas();
    } catch (error) {
      console.error('Error al iniciar tarea:', error);
    }
  };

  const obtenerColorPrioridad = (prioridad: string) => {
    switch (prioridad) {
      case 'High':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'Low':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  const obtenerColorEstado = (estado: string) => {
    switch (estado) {
      case 'Completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-300 dark:border-green-700';
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-300 dark:border-blue-700';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-300 dark:border-yellow-700';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 border-gray-300 dark:border-gray-700';
    }
  };

  const esTareaVencida = (fechaVencimiento: string) => {
    return new Date(fechaVencimiento) < new Date();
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
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mis Tareas</h2>
        <p className="text-slate-500 dark:text-slate-400">
          Gestiona y completa tus tareas asignadas
        </p>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total Tareas</p>
              <h3 className="text-3xl font-bold">{estadisticas.total}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <CheckSquare size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm mb-1">Pendientes</p>
              <h3 className="text-3xl font-bold">{estadisticas.pendientes}</h3>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Clock size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">En Progreso</p>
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
              <CheckSquare size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Filtros y Búsqueda */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Buscar tareas..."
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
      <div className="space-y-4">
        {tareasFiltradas.map((tarea) => {
          const vencida = esTareaVencida(tarea.dueDate) && tarea.status !== 'Completed';
          
          return (
            <Card key={tarea.id} className={`border-l-4 ${obtenerColorEstado(tarea.status)}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                        {tarea.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {tarea.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 text-xs rounded-full ${obtenerColorPrioridad(tarea.priority)}`}>
                        {tarea.priority}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${obtenerColorEstado(tarea.status)}`}>
                        {tarea.status === 'In Progress' ? 'En Progreso' : tarea.status === 'Pending' ? 'Pendiente' : 'Completada'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} />
                      <span>
                        Vence: {new Date(tarea.dueDate).toLocaleDateString('es-EC')}
                      </span>
                    </div>
                    {vencida && (
                      <span className="flex items-center gap-1 text-red-500">
                        <AlertCircle size={14} />
                        Vencida
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {tarea.status === 'Pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => iniciarTarea(tarea.id)}
                      >
                        Iniciar Tarea
                      </Button>
                    )}
                    {tarea.status === 'In Progress' && (
                      <Button
                        size="sm"
                        onClick={() => completarTarea(tarea.id)}
                      >
                        <CheckSquare size={16} className="mr-2" />
                        Completar
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {tareasFiltradas.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <CheckSquare size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-400">No hay tareas para mostrar</p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default MisTareasPage;
