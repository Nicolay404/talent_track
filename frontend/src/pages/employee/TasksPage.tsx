import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { 
  CheckSquare, Calendar, Filter, 
  CheckCircle2, Loader2, AlertCircle, Clock
} from "lucide-react";
import tasksService, { Task } from "../../services/employee/tasks.service";

export default function TasksPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await tasksService.getMyTasks();
      setTasks(data);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setError("No se pudieron cargar tus tareas.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProgress = async (id: number, progress: number) => {
    try {
      const status = progress === 100 ? "Completed" : "In Progress";
      await tasksService.updateTaskStatus(id, { progress, status });
      fetchTasks(); // Recargar datos
    } catch (err) {
      console.error("Error updating task:", err);
    }
  };

  // Filtrado
  const filteredTasks = tasks.filter(task => {
    if (filter === "all") return true;
    if (filter === "completed") return task.status === "Completed";
    if (filter === "pending") return task.status !== "Completed";
    return true;
  });

  const getPriorityBadge = (priority: string) => {
    const styles: Record<string, string> = {
      High: "bg-red-50 text-red-700 ring-red-600/10",
      Medium: "bg-amber-50 text-amber-700 ring-amber-600/10",
      Low: "bg-slate-50 text-slate-600 ring-slate-500/10",
    };
    const labels: Record<string, string> = { High: "Alta", Medium: "Media", Low: "Baja" };
    
    return (
      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${styles[priority] || styles.Low}`}>
        {labels[priority]}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-5xl p-6 space-y-8 animate-fade-in">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CheckSquare className="text-red-600" />
            {t('employeeTasks.title')}
          </h1>
          <p className="text-slate-500 mt-1">{t('employeeTasks.subtitle')}</p>
        </div>

        {/* Filtros Visuales */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          {[
            { key: "all", label: t('employeeTasks.filters.all') },
            { key: "pending", label: t('employeeTasks.filters.pending') },
            { key: "completed", label: t('employeeTasks.filters.completed') }
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filter === f.key 
                ? 'bg-white text-slate-800 shadow-sm font-bold' 
                : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenido */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-slate-400 h-10 w-10"/></div>
      ) : error ? (
        <div className="text-center py-20 text-red-500 bg-red-50 rounded-2xl border border-dashed border-red-200">
          <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p>{error}</p>
          <button 
            onClick={fetchTasks}
            className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-lg text-sm font-bold hover:bg-red-200 transition-colors"
          >
            Reintentar
          </button>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="text-center py-20 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p>No hay tareas en esta categoría.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredTasks.map((task) => (
            <div 
              key={task.id} 
              className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm transition-all hover:shadow-md group"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <h3 className={`font-bold text-lg ${task.status === 'Completed' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                            {task.title}
                        </h3>
                        {getPriorityBadge(task.priority)}
                    </div>
                    {task.description && <p className="text-sm text-slate-500">{task.description}</p>}
                </div>
                {task.status === 'Completed' ? (
                    <CheckCircle2 className="text-emerald-500 h-6 w-6" />
                ) : (
                    <Clock className="text-slate-300 h-5 w-5" />
                )}
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-500 mt-4 pt-4 border-t border-slate-50">
                 <div className="flex items-center gap-1">
                    <Calendar size={14} />
                    <span>Vence: <span className="font-medium text-slate-700">{task.dueDate}</span></span>
                 </div>
                 
                 <div className="flex-1 flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider">Progreso</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                            className={`h-full rounded-full transition-all duration-500 ${task.progress === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`} 
                            style={{ width: `${task.progress}%` }}
                        />
                    </div>
                    <span className="font-bold text-slate-700">{task.progress}%</span>
                 </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}