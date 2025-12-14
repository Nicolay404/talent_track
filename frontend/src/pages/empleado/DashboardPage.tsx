import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, Calendar, TrendingUp, Award, Target } from 'lucide-react';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { serviciosAPI } from '../../services/serviciosAPI';

const DashboardEmpleado: React.FC = () => {
  const { usuario } = useAuth();
  const [estadisticas, setEstadisticas] = useState({
    tareas_completadas: 0,
    tareas_pendientes: 0,
    dias_trabajados: 0,
    solicitudes_activas: 0,
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [tareas, solicitudes, asistencias] = await Promise.all([
        serviciosAPI.tareas.listarTareas({ asignadoA: usuario?.id }),
        serviciosAPI.solicitudes.listarSolicitudes(),
        serviciosAPI.asistencia.listarRegistros({ usuarioId: usuario?.id }),
      ]);

      const tareasCompletadas = tareas.filter((t: any) => t.status === 'Completed').length;
      const tareasPendientes = tareas.filter((t: any) => t.status !== 'Completed').length;
      const solicitudesActivas = solicitudes.filter((s: any) => s.estado === 'pendiente').length;

      setEstadisticas({
        tareas_completadas: tareasCompletadas,
        tareas_pendientes: tareasPendientes,
        dias_trabajados: asistencias.length,
        solicitudes_activas: solicitudesActivas,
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
      titulo: 'Tareas Completadas',
      valor: estadisticas.tareas_completadas,
      icono: CheckCircle,
      color: 'from-green-500 to-green-600',
      descripcion: 'Este mes',
    },
    {
      titulo: 'Tareas Pendientes',
      valor: estadisticas.tareas_pendientes,
      icono: Clock,
      color: 'from-orange-500 to-orange-600',
      descripcion: 'Por completar',
    },
    {
      titulo: 'Días Trabajados',
      valor: estadisticas.dias_trabajados,
      icono: Calendar,
      color: 'from-blue-500 to-blue-600',
      descripcion: 'Este mes',
    },
    {
      titulo: 'Solicitudes Activas',
      valor: estadisticas.solicitudes_activas,
      icono: Clock,
      color: 'from-purple-500 to-purple-600',
      descripcion: 'En proceso',
    },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mi Dashboard</h2>
        <p className="text-slate-500 dark:text-slate-400">
          Bienvenido de nuevo, {usuario?.username}
        </p>
      </div>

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
        {/* Mi Rendimiento */}
        <Card title="Mi Rendimiento">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">Productividad</span>
                <span className="font-semibold text-slate-900 dark:text-white">88%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full" style={{ width: '88%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">Puntualidad</span>
                <span className="font-semibold text-slate-900 dark:text-white">95%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full" style={{ width: '95%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-600 dark:text-slate-400">Calidad</span>
                <span className="font-semibold text-slate-900 dark:text-white">92%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full" style={{ width: '92%' }}></div>
              </div>
            </div>
          </div>
        </Card>

        {/* Objetivos del Mes */}
        <Card title="Objetivos del Mes">
          <div className="space-y-3">
            {[
              { objetivo: 'Completar 15 tareas', progreso: 80, completadas: 12, total: 15 },
              { objetivo: 'Asistencia perfecta', progreso: 95, completadas: 19, total: 20 },
              { objetivo: 'Capacitaciones', progreso: 67, completadas: 2, total: 3 },
            ].map((item, index) => (
              <div key={index} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{item.objetivo}</p>
                  <span className="text-xs font-semibold text-brand-600">{item.completadas}/{item.total}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                  <div 
                    className="bg-gradient-to-r from-brand-500 to-brand-600 h-1.5 rounded-full transition-all duration-300" 
                    style={{ width: `${item.progreso}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Gráfico de Actividad */}
      <Card title="Mi Actividad - Últimos 7 Días">
        <div className="h-64 flex items-center justify-center text-slate-400">
          <TrendingUp size={48} className="mr-4" />
          <p>Gráfico de actividad semanal (implementar con recharts)</p>
        </div>
      </Card>

      {/* Logros Recientes */}
      <Card title="Logros Recientes">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { titulo: 'Puntualidad Perfecta', descripcion: '30 días consecutivos', icono: Award, color: 'from-yellow-500 to-yellow-600' },
            { titulo: 'Top Performer', descripcion: 'Este mes', icono: Target, color: 'from-green-500 to-green-600' },
            { titulo: 'Trabajo en Equipo', descripcion: '5 proyectos colaborativos', icono: CheckCircle, color: 'from-blue-500 to-blue-600' },
          ].map((logro, index) => {
            const Icono = logro.icono;
            return (
              <div key={index} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 text-center">
                <div className={`w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br ${logro.color} flex items-center justify-center`}>
                  <Icono size={32} className="text-white" />
                </div>
                <h4 className="font-semibold text-slate-900 dark:text-white mb-1">{logro.titulo}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">{logro.descripcion}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default DashboardEmpleado;
