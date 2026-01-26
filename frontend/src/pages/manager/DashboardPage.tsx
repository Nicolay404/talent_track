import React, { useState, useEffect } from 'react';
import { BarChart3, Users, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import Card from '../../components/ui/Card';
import { serviciosAPI } from '../../services/serviciosAPI';
import ActiveBanners from '../../components/layout/ActiveBanners';

const DashboardManager: React.FC = () => {
  const [estadisticas, setEstadisticas] = useState({
    miembros_equipo: 0,
    tareas_pendientes: 0,
    tareas_completadas: 0,
    solicitudes_pendientes: 0,
  });
  const [cargando, setCargando] = useState(true);
  const [productivityData] = useState([]); // Datos de productividad (se pueden cargar de la API de KPIs en el futuro)

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      // 1. Obtener mi perfil para saber mi ID de empleado (Manager)
      const miPerfil = await serviciosAPI.empleados.obtenerMiPerfil();
      const managerId = miPerfil.id;

      // 2. Cargar datos reales en paralelo
      const [miEquipo, tareas, solicitudes] = await Promise.all([
        serviciosAPI.empleados.listarEmpleados({ manager_id: managerId }),
        serviciosAPI.tareas.listarTareas(),
        serviciosAPI.solicitudes.listarSolicitudes({ estado: 'PENDIENTE' }),
      ]);

      // Filtrar tareas por estado real del backend
      const tareasPendientes = tareas.filter((t: any) => 
        ['PENDIENTE', 'REVISAR', 'TODO', 'IN_PROGRESS'].includes(t.estado)
      );
      
      const tareasCompletadas = tareas.filter((t: any) => 
        ['COMPLETADA', 'DONE', 'FINALIZADA'].includes(t.estado)
      );

      setEstadisticas({
        miembros_equipo: miEquipo.length,
        tareas_pendientes: tareasPendientes.length,
        tareas_completadas: tareasCompletadas.length,
        solicitudes_pendientes: solicitudes.length,
      });
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const tarjetasEstadisticas = [
    {
      titulo: 'Mi Equipo',
      valor: estadisticas.miembros_equipo,
      icono: Users,
      color: 'from-blue-500 to-blue-600',
      descripcion: 'Miembros activos',
    },
    {
      titulo: 'Tareas Pendientes',
      valor: estadisticas.tareas_pendientes,
      icono: Clock,
      color: 'from-orange-500 to-orange-600',
      descripcion: 'Por completar',
    },
    {
      titulo: 'Tareas Completadas',
      valor: estadisticas.tareas_completadas,
      icono: CheckCircle,
      color: 'from-green-500 to-green-600',
      descripcion: 'Este mes',
    },
    {
      titulo: 'Solicitudes',
      valor: estadisticas.solicitudes_pendientes,
      icono: Clock,
      color: 'from-purple-500 to-purple-600',
      descripcion: 'Por revisar',
    },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard Manager</h2>
        <p className="text-slate-500 dark:text-slate-400">
          Resumen de tu equipo y actividades
        </p>
      </div>

      <ActiveBanners />

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {tarjetasEstadisticas.map((tarjeta, index) => {
          const Icono = tarjeta.icono;
          return (
            <Card key={index} className="relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${tarjeta.color} opacity-10 rounded-full -mr-16 -mt-16`}></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 rounded-lg bg-gradient-to-br ${tarjeta.color}`}>
                    <Icono size={24} className="text-white" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
                  {tarjeta.valor}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{tarjeta.titulo}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{tarjeta.descripcion}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rendimiento del Equipo */}
        <Card title="Rendimiento del Equipo">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">Productividad</span>
                <span className="font-semibold text-slate-900 dark:text-white">85%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full" style={{ width: '85%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">Asistencia</span>
                <span className="font-semibold text-slate-900 dark:text-white">92%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full" style={{ width: '92%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">Satisfacción</span>
                <span className="font-semibold text-slate-900 dark:text-white">78%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full" style={{ width: '78%' }}></div>
              </div>
            </div>
          </div>
        </Card>

        {/* Actividad Reciente */}
        <Card title="Actividad Reciente">
          <div className="space-y-3">
            {equipo && equipo.length > 0 ? (
              equipo.map((item, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white text-xs font-bold">
                    {item.first_name ? item.first_name[0] : (item.username ? item.username[0] : 'U')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">Usuario Activo</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.first_name || item.username} • En línea</p>
                  </div>
                </div>
              )).slice(0, 3)
            ) : (
                <div className="text-center py-8 text-slate-500 italic text-sm">
                    No hay actividad reciente registrada.
                </div>
            )}
          </div>
        </Card>
      </div>

      {/* Gráfico de Productividad */}
      <Card title="Tendencia de Productividad">
        {productivityData && productivityData.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productivityData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="productivity" fill="#10B981" />
                <Bar dataKey="tasks" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 bg-slate-50 dark:bg-slate-800/50 rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700">
            <p className="text-slate-500 dark:text-slate-400">Sin datos suficientes para mostrar el gráfico</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default DashboardManager;
