import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '../../services/employee/tasks.service';
import { Calendar, Flag } from 'lucide-react';

interface KanbanCardProps {
  task: Task;
}

export const KanbanCard: React.FC<KanbanCardProps> = ({ task }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id.toString() });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 50 : 'auto',
  };

  const getPriorityColor = (priority: string) => {
    const p = priority?.toLowerCase();
    if (p === 'high' || p === 'alta') return 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 ring-red-500/20';
    if (p === 'medium' || p === 'media') return 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 ring-amber-500/20';
    if (p === 'low' || p === 'baja') return 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20';
    return 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 ring-slate-500/20';
  };

  const getPriorityLabel = (priority: string) => {
    const p = priority?.toLowerCase();
    if (p === 'high' || p === 'alta') return 'Alta';
    if (p === 'medium' || p === 'media') return 'Media';
    if (p === 'low' || p === 'baja') return 'Baja';
    return priority;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`bg-white dark:bg-slate-900 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-800 cursor-grab active:cursor-grabbing hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all ${
        isDragging ? 'shadow-xl ring-2 ring-blue-500/50' : ''
      }`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${getPriorityColor(task.priority)}`}>
            {getPriorityLabel(task.priority)}
          </span>
          <Flag className={`w-3.5 h-3.5 ${
            task.priority?.toLowerCase() === 'high' || task.priority?.toLowerCase() === 'alta' ? 'text-red-500' :
            task.priority?.toLowerCase() === 'medium' || task.priority?.toLowerCase() === 'media' ? 'text-amber-500' : 'text-emerald-500'
          }`} />
        </div>

        <h3 className="font-medium text-slate-800 dark:text-slate-200 leading-snug">
          {task.title}
        </h3>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          <Calendar className="w-3.5 h-3.5" />
          <span>
            {task.dueDate 
              ? new Date(task.dueDate).toLocaleDateString() 
              : 'Sin fecha'}
          </span>
        </div>
      </div>
    </div>
  );
};
