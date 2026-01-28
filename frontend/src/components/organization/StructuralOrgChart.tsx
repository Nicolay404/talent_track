import React from 'react';
import { StructuralNode, OrgEmployee } from '../../services/organigrama.service';
import { Building2, Landmark, Users } from 'lucide-react';
import UserAvatar from '../ui/UserAvatar';

interface Props {
  node: StructuralNode;
  isRoot?: boolean;
}

const EmployeeCard: React.FC<{ employee: OrgEmployee }> = ({ employee }) => (
  <div className="flex items-center gap-3 p-2 rounded-lg bg-white/50 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50 shadow-sm hover:shadow-md transition-all group">
    <UserAvatar src={employee.foto} name={employee.nombre} size="sm" />
    <div className="flex-1 min-w-0">
      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-brand-600 transition-colors">
        {employee.nombre}
      </p>
      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
        {employee.puesto}
      </p>
    </div>
  </div>
);

const StructuralOrgChart: React.FC<Props> = ({ node, isRoot = false }) => {
  const isSede = node.tipo === 'SEDE';

  return (
    <div className={`${isRoot ? 'w-full' : 'ml-8 relative'}`}>
      {/* Línea conectora vertical para hijos */}
      {!isRoot && (
        <div className="absolute -left-4 top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-700">
          <div className="absolute top-8 left-0 w-4 h-px bg-slate-200 dark:bg-slate-700"></div>
        </div>
      )}

      <div className={`
        mb-6 rounded-2xl overflow-hidden
        ${isSede 
          ? 'bg-gradient-to-br from-brand-50 to-white dark:from-slate-900 dark:to-slate-800 border-2 border-brand-200 dark:border-brand-900 shadow-xl' 
          : 'bg-white/40 dark:bg-slate-800/40 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-sm'
        }
      `}>
        {/* Cabecera de la Unidad */}
        <div className={`px-4 py-3 flex items-center gap-3 ${isSede ? 'bg-brand-600 text-white' : 'border-b border-slate-100 dark:border-slate-700'}`}>
          {isSede ? <Landmark size={20} /> : <Building2 size={16} className="text-brand-500" />}
          <div>
            <h4 className={`font-black uppercase tracking-wider ${isSede ? 'text-sm' : 'text-xs text-slate-700 dark:text-white'}`}>
              {node.nombre}
            </h4>
            <span className={`text-[10px] font-bold opacity-70 ${isSede ? 'text-brand-100' : 'text-slate-400'}`}>
              {node.tipo}
            </span>
          </div>
        </div>

        {/* Contenido: Empleados y luego hijos */}
        <div className="p-4 space-y-4">
          {/* Empleados Directos */}
          {node.empleados.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Users size={12} className="text-slate-400" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Colaboradores</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {node.empleados.map(emp => (
                  <EmployeeCard key={emp.id} employee={emp} />
                ))}
              </div>
            </div>
          )}

          {/* Unidades Hijas (Recursión) */}
          {node.children.length > 0 && (
            <div className="pt-2">
              <div className="space-y-4">
                {node.children.map(child => (
                  <StructuralOrgChart key={child.id} node={child} />
                ))}
              </div>
            </div>
          )}
          
          {node.empleados.length === 0 && node.children.length === 0 && (
            <p className="text-[10px] italic text-slate-400 text-center py-2">
              Unidad vacía sin sub-divisiones
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StructuralOrgChart;
