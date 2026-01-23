import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { KanbanCard } from './KanbanCard';
import { Task } from '../../services/employee/tasks.service';

interface KanbanColumnProps {
  id: string;
  title: string;
  tasks: Task[];
  borderColor: string;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({ id, title, tasks, borderColor }) => {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div className="flex flex-col flex-1 min-w-[320px] max-w-sm h-full max-h-screen">
      {/* Column Header */}
      <div className={`flex items-center justify-between mb-3 px-4 py-3 bg-white dark:bg-slate-900 border-t-4 ${borderColor} rounded-t shadow-sm`}>
        <div className="flex items-center gap-2">
          <h2 className="font-bold text-slate-700 dark:text-slate-300 text-xs uppercase tracking-widest">
            {title}
          </h2>
          <span className="flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 w-5 h-5 rounded text-[10px] font-bold">
            {tasks.length}
          </span>
        </div>
      </div>

      {/* Column Content */}
      <div
        ref={setNodeRef}
        className="flex-1 bg-gray-100/50 dark:bg-slate-900/40 p-3 rounded-b border-x border-b border-gray-200/50 dark:border-slate-800/50 overflow-y-auto min-h-[500px]"
      >
        <div className="flex flex-col gap-3">
          <SortableContext items={tasks.map(t => t.id.toString())} strategy={verticalListSortingStrategy}>
            {tasks.map((task) => (
              <KanbanCard key={task.id} task={task} />
            ))}
          </SortableContext>
        </div>
      </div>
    </div>
  );
};
