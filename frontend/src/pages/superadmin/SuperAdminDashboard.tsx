import React from 'react';
import { ArrowUpRight, ArrowDownRight, Users, Clock, Building2, AlertCircle } from 'lucide-react';
import Card from '../../components/ui/Card';

interface StatCardProps {
  title: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  icon: React.ElementType;
  colorClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, trend, trendUp, icon: Icon, colorClass }) => (
  <Card className="p-6">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{value}</h3>
      </div>
      <div className={`p-2 rounded-lg ${colorClass} bg-opacity-10`}>
        <Icon size={20} className={colorClass.replace('bg-', 'text-')} />
      </div>
    </div>
    {trend && (
      <div className="mt-4 flex items-center gap-1 text-xs font-medium">
        {trendUp ? (
          <ArrowUpRight size={14} className="text-green-500" />
        ) : (
          <ArrowDownRight size={14} className="text-red-500" />
        )}
        <span className={trendUp ? 'text-green-500' : 'text-red-500'}>{trend}</span>
        <span className="text-slate-400">vs mes anterior</span>
      </div>
    )}
  </Card>
);

const SuperAdminDashboard: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard - Super Admin</h2>
        <p className="text-slate-500">Resumen general del sistema</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Empresas"
          value="24"
          trend="+3"
          trendUp={true}
          icon={Building2}
          colorClass="bg-blue-500 text-blue-600"
        />
        <StatCard
          title="Total Usuarios"
          value="1,850"
          trend="+125"
          trendUp={true}
          icon={Users}
          colorClass="bg-green-500 text-green-600"
        />
        <StatCard
          title="Sesiones Activas"
          value="342"
          trend="-12"
          trendUp={false}
          icon={Clock}
          colorClass="bg-orange-500 text-orange-600"
        />
        <StatCard
          title="Alertas Sistema"
          value="8"
          trend="+2"
          trendUp={false}
          icon={AlertCircle}
          colorClass="bg-brand-500 text-brand-600"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Empresas por Mes">
          <div className="h-64 flex items-center justify-center text-slate-400">
            <p>Gráfico de empresas registradas por mes</p>
          </div>
        </Card>

        <Card title="Usuarios por Rol">
          <div className="h-64 flex items-center justify-center text-slate-400">
            <p>Distribución de usuarios por rol</p>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card title="Actividad Reciente del Sistema">
        <div className="space-y-4">
          {[
            { action: 'Nueva empresa registrada', entity: 'TechGlobal Inc.', time: 'Hace 5 min' },
            { action: 'Usuario creado', entity: 'juan.perez@example.com', time: 'Hace 12 min' },
            { action: 'Configuración actualizada', entity: 'Sistema de notificaciones', time: 'Hace 1 hora' },
          ].map((item, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{item.action}</p>
                <p className="text-xs text-slate-500">{item.entity}</p>
              </div>
              <span className="text-xs text-slate-400">{item.time}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default SuperAdminDashboard;
