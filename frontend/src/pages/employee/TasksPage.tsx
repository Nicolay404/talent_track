import React, { useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  CheckSquare, Loader2, AlertCircle,
  Search, RefreshCw, Folder
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  rectIntersection,
  TouchSensor,
} from "@dnd-kit/core";
import { toast } from "react-toastify";
import tasksService, { Task, Project } from "../../services/employee/tasks.service";
import { KanbanColumn } from "../../components/kanban/KanbanColumn";

type ColumnId = "PENDIENTE" | "EN_PROGRESO" | "COMPLETADA";

interface Columns {
  PENDIENTE: Task[];
  EN_PROGRESO: Task[];
  COMPLETADA: Task[];
}

const TasksPage = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [columns, setColumns] = useState<Columns>({
    PENDIENTE: [],
    EN_PROGRESO: [],
    COMPLETADA: [],
  });

  // Sensores para Drag & Drop (Mouse y Touch)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    })
  );

  const fetchProjects = useCallback(async () => {
    try {
      const data = await tasksService.getProjects();
      setProjects(data);
    } catch (err) {
      console.error("Error fetching projects:", err);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const tasks = await tasksService.getMyTasks(selectedProject);

      const newColumns: Columns = {
        PENDIENTE: [],
        EN_PROGRESO: [],
        COMPLETADA: [],
      };

      tasks.forEach(task => {
        const s = task.status?.toLowerCase();
        if (s === 'completed' || s === 'completada') {
          newColumns.COMPLETADA.push(task);
        } else if (s === 'in progress' || s === 'en_progreso') {
          newColumns.EN_PROGRESO.push(task);
        } else {
          newColumns.PENDIENTE.push(task);
        }
      });

      setColumns(newColumns);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      toast.error(t('employeeTasks.messages.loadError'));
    } finally {
      setLoading(false);
    }
  }, [selectedProject, t]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id.toString();
    const overId = over.id.toString();

    let sourceCol: ColumnId | null = null;
    let targetCol: ColumnId | null = null;
    let taskToMove: Task | null = null;

    // Localizar origen y tarea
    const colIds = Object.keys(columns) as ColumnId[];

    for (const colId of colIds) {
      const found = columns[colId].find(t => t.id.toString() === taskId);
      if (found) {
        sourceCol = colId;
        taskToMove = found;
        break;
      }
    }

    // Localizar destino (puede ser el ID de la columna o el ID de otra tarea)
    if (overId in columns) {
      targetCol = overId as ColumnId;
    } else {
      for (const colId of colIds) {
        if (columns[colId].some(t => t.id.toString() === overId)) {
          targetCol = colId;
          break;
        }
      }
    }

    if (!sourceCol || !targetCol || !taskToMove || sourceCol === targetCol) return;

    // --- Optimistic UI Update ---
    const prevColumns = { ...columns };

    // Clonación profunda de las columnas involucradas para evitar mutaciones directas
    const newColumns: Columns = {
      ...columns,
      [sourceCol]: columns[sourceCol].filter(t => t.id.toString() !== taskId),
    };

    // Calcular nuevo progreso y estado
    const newProgress = targetCol === 'PENDIENTE' ? 0 : targetCol === 'EN_PROGRESO' ? 50 : 100;
    const updatedTask: Task = {
      ...taskToMove,
      progress: newProgress,
      status: targetCol === 'PENDIENTE' ? 'Pending' : targetCol === 'EN_PROGRESO' ? 'In Progress' : 'Completed'
    };

    // Insertar en la nueva columna
    newColumns[targetCol] = [...newColumns[targetCol], updatedTask];
    setColumns(newColumns);

    // --- API Call ---
    try {
      await tasksService.actualizarTarea(taskToMove.id, {
        estado: targetCol,
        progreso: newProgress
      });
      toast.success(t('employeeTasks.messages.moveSuccess', { status: targetCol.replace('_', ' ') }), {
        position: "bottom-right",
        autoClose: 2000
      });
    } catch (err) {
      console.error("Error al actualizar estado en API:", err);
      toast.error(t('employeeTasks.messages.syncError'));
      setColumns(prevColumns);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden font-sans">
      {/* Top Header - Estilo Jira */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 py-5">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
              <span>{t('employeeTasks.breadcrumb.projects')}</span>
              <span>/</span>
              <span>{t('employeeTasks.breadcrumb.tasks')}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3">
              <div className="p-2 bg-blue-600 rounded-lg text-white">
                <CheckSquare size={20} />
              </div>
              {t('employeeTasks.title')}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Filtro de Proyecto - Solicitado por el usuario */}
            <div className="relative flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg border-2 border-transparent focus-within:border-blue-500/50 transition-all shadow-inner px-3">
              <Folder className="w-4 h-4 text-slate-400 dark:text-slate-500 mr-2" />
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="bg-transparent py-2 text-sm text-slate-700 dark:text-slate-200 font-medium focus:outline-none min-w-[180px] cursor-pointer"
              >
                <option value="all" className="dark:bg-slate-900">{t('employeeTasks.filters.allProjects')}</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id} className="dark:bg-slate-900">{p.nombre}</option>
                ))}
              </select>
            </div>

            <div className="relative group">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-500 transition-colors" />
              <input
                type="text"
                placeholder={t('employeeTasks.filters.search')}
                className="pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-transparent border-2 focus:border-blue-500/50 focus:bg-white dark:focus:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-200 focus:outline-none transition-all w-48 shadow-inner placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <button
              onClick={fetchTasks}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 transition-all shadow-sm active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {t('employeeTasks.actions.refresh')}
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board Container */}
      <div className="flex-1 overflow-x-auto p-8 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800 scrollbar-track-transparent">
        <div className="max-w-[1600px] mx-auto h-full min-h-[500px]">
          {loading && Object.values(columns).every(c => c.length === 0) ? (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-slate-400 dark:text-slate-600">
              <div className="relative">
                <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
                </div>
              </div>
              <p className="font-semibold text-slate-600 dark:text-slate-400 animate-pulse">{t('employeeTasks.messages.loading')}</p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={rectIntersection}
              onDragEnd={handleDragEnd}
            >
              <div className="flex gap-8 h-full items-start pb-8">
                <KanbanColumn
                  id="PENDIENTE"
                  title={t('employeeTasks.columns.todo')}
                  tasks={columns.PENDIENTE}
                  borderColor="border-red-500"
                />
                <KanbanColumn
                  id="EN_PROGRESO"
                  title={t('employeeTasks.columns.inProgress')}
                  tasks={columns.EN_PROGRESO}
                  borderColor="border-blue-500"
                />
                <KanbanColumn
                  id="COMPLETADA"
                  title={t('employeeTasks.columns.done')}
                  tasks={columns.COMPLETADA}
                  borderColor="border-emerald-500"
                />
              </div>
            </DndContext>
          )}

          {!loading && Object.values(columns).every(c => c.length === 0) && (
            <div className="flex flex-col items-center justify-center h-[50vh] gap-5 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white/50 dark:bg-slate-900/50">
              <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-400 dark:text-slate-600">
                <AlertCircle size={40} />
              </div>
              <div className="text-center max-w-sm">
                <p className="font-bold text-slate-600 dark:text-slate-300 text-xl mb-1">{t('employeeTasks.messages.emptyTitle')}</p>
                <p className="text-slate-500 dark:text-slate-400 text-sm">{t('employeeTasks.messages.emptyDescription')}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TasksPage;