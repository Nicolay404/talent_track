import React, { useState, useEffect } from 'react';
import { Users, UserCheck, UserX, TrendingUp, Clock, Calendar, AlertCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import dashboardService, { RRHHDashboardStats } from '../../services/dashboard.service';
import { employeeService } from '../../services/employee.service';
import ActiveBanners from '../../components/layout/ActiveBanners';

const DashboardRRHH: React.FC = () => {
  const [estadisticas, setEstadisticas] = useState<RRHHDashboardStats | null>(null);
  const [cumpleanos, setCumpleanos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [stats, births] = await Promise.all([
        dashboardService.getStats(),
        employeeService.getProximosCumpleanos()
      ]);
      setEstadisticas(stats);
      setCumpleanos(births);
    } catch (error) {
      console.error('Error al cargar datos del dashboard:', error);
    } finally {
      setCargando(false);
    }
  };

  const formatearFechaCumple = (fechaStr: string) => {
    if (!fechaStr) return '';
    try {
      const meses = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
      ];
      // El formato del backend es YYYY-MM-DD
      const [, mes, dia] = fechaStr.split('-');
      return `${parseInt(dia)} de ${meses[parseInt(mes) - 1]}`;
    } catch (e) {
      return fechaStr;
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  const tarjetasEstadisticas = [
    {
      titulo: 'Total Empleados',
      valor: estadisticas?.total_empleados || 0,
      icono: Users,
      color: 'from-blue-500 to-blue-600',
      cambio: '+12%',
    },
    {
      titulo: 'Onboarding Activos',
      valor: estadisticas?.onboarding_activos || 0,
      icono: UserCheck,
      color: 'from-green-500 to-green-600',
      cambio: '+5%',
    },
    {
      titulo: 'Ausencias Hoy',
      valor: estadisticas?.ausencias_hoy || 0,
      icono: UserX,
      color: 'from-orange-500 to-orange-600',
      cambio: '-3%',
    },
    {
      titulo: 'Promedio Asistencia',
      valor: `${estadisticas?.promedio_asistencia || 0}%`,
      icono: Clock,
      color: 'from-purple-500 to-purple-600',
      cambio: '+2%',
    },
  ];

  return (
    <div className="animate-fade-in space-y-4 sm:space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">Dashboard RRHH</h2>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1">
          Resumen general de recursos humanos
        </p>
      </div>

      <ActiveBanners />

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {tarjetasEstadisticas.map((tarjeta, index) => {
          const Icono = tarjeta.icono;
          return (
            <Card key={index} className="relative overflow-hidden hover:shadow-lg transition-shadow duration-200">
              <div className={`absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br ${tarjeta.color} opacity-10 rounded-full -mr-12 -mt-12 sm:-mr-16 sm:-mt-16`}></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <div className={`p-2.5 sm:p-3 rounded-lg bg-gradient-to-br ${tarjeta.color}`}>
                    <Icono size={20} className="sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-green-600 dark:text-green-400">
                    {tarjeta.cambio}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-1">
                  {tarjeta.valor}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{tarjeta.titulo}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Próximos Cumpleaños */}
        <Card title="Próximos Cumpleaños">
          <div className="space-y-2 sm:space-y-3">
            {cumpleanos.length > 0 ? (
              cumpleanos.map((emp, index) => (
                <div key={index} className="flex items-center gap-3 p-2.5 sm:p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer active:scale-[0.98]">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {getInitials(emp.nombre_completo || 'User')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white text-sm sm:text-base truncate">
                      {emp.nombre_completo}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      {formatearFechaCumple(emp.fecha_nacimiento)}
                    </p>
                  </div>
                  <Calendar size={16} className="sm:w-5 sm:h-5 text-slate-400 flex-shrink-0" />
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400 italic">
                No hay cumpleaños próximos en los próximos 30 días.
              </div>
            )}
          </div>
        </Card>

        {/* Alertas Recientes */}
        <Card title="Alertas y Notificaciones">
          <div className="space-y-2 sm:space-y-3">
            {[
              { texto: '3 solicitudes de vacaciones por aprobar', tipo: 'warning' },
              { texto: '2 empleados sin registro de asistencia hoy', tipo: 'error' },
              { texto: '5 contratos por renovar este mes', tipo: 'info' },
            ].map((alerta, index) => (
              <div key={index} className="flex items-start gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <AlertCircle size={16} className={`sm:w-5 sm:h-5 mt-0.5 flex-shrink-0 ${
                  alerta.tipo === 'error' ? 'text-red-500' : 
                  alerta.tipo === 'warning' ? 'text-orange-500' : 
                  'text-blue-500'
                }`} />
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex-1">{alerta.texto}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Gráfico de Asistencia Semanal */}
      <Card title="Tendencia de Asistencia - Última Semana">
        <div className="h-48 sm:h-64 flex flex-col sm:flex-row items-center justify-center text-slate-400 gap-3 sm:gap-4">
          <TrendingUp size={40} className="sm:w-12 sm:h-12" />
          <p className="text-sm sm:text-base text-center">Gráfico de asistencia semanal (implementar con recharts)</p>
        </div>
      </Card>
    </div>
  );
};

export default DashboardRRHH;
