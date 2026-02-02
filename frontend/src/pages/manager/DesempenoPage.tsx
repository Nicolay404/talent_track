import React, { useState, useEffect } from 'react';
import { TrendingUp, Target, Award, Users, BarChart2 } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';

const DesempenoPage: React.FC = () => {
  const [miembrosEquipo, setMiembrosEquipo] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [tareas, setTareas] = useState<any[]>([]);
  const [solicitudes, setSolicitudes] = useState<any[]>([]);
  const [tendencias, setTendencias] = useState<any[]>([]);
  const [miembrosStats, setMiembrosStats] = useState<any[]>([]);
  const [objetivosMes, setObjetivosMes] = useState<any[]>([]);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const hoy = new Date();
      // 1. Obtener mi perfil para saber mi ID de manager
      const miPerfil = await serviciosAPI.empleados.obtenerMiPerfil();
      
      // 2. Cargar mis subordinados (Empleado objects)
      const equipo = await serviciosAPI.empleados.listarEmpleados({ 
        manager_id: miPerfil.id 
      });
      setMiembrosEquipo(equipo);

      try {
        // 3. Cargar tareas (ya filtradas por visibilidad en el backend)
        const tareasRes = await serviciosAPI.tareas.listarTareas();
        setTareas(tareasRes);
      } catch (e) {
        console.warn('No se pudieron cargar tareas:', e);
      }

      try {
        const solicitudesRes = await serviciosAPI.solicitudes.listarSolicitudes();
        setSolicitudes(solicitudesRes || []);
      } catch (e) {
        console.warn('No se pudieron cargar solicitudes:', e);
      }

      const inicioRango = new Date(hoy.getFullYear(), hoy.getMonth() - 5, 1);
      const finRango = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0, 23, 59, 59, 999);
      let asistenciaRango: any[] = [];
      try {
        const formatoFecha = (d: Date) => d.toISOString().slice(0, 10);
        asistenciaRango = await serviciosAPI.asistencia.listarRegistros({
          fechaInicio: formatoFecha(inicioRango),
          fechaFin: formatoFecha(finRango),
        });
      } catch (e) {
        asistenciaRango = [];
      }

      const labels = Array.from({ length: 6 }).map((_, idx) => {
        const d = new Date(hoy.getFullYear(), hoy.getMonth() - (5 - idx), 1);
        const label = d.toLocaleString('es-ES', { month: 'short' });
        return { year: d.getFullYear(), month: d.getMonth(), label: label.charAt(0).toUpperCase() + label.slice(1) };
      });

      const tendenciasCalc = labels.map((m) => {
        const inicio = new Date(m.year, m.month, 1);
        const fin = new Date(m.year, m.month + 1, 0, 23, 59, 59, 999);
        const tareasMes = tareas.filter((t: any) => {
          const fecha = t.createdAt || t.updatedAt;
          if (!fecha) return false;
          const f = new Date(fecha);
          return f >= inicio && f <= fin;
        });
        const completadas = tareasMes.filter((t: any) => t.status === 'Completed');
        const productividad = tareasMes.length > 0
          ? Math.round((completadas.length / tareasMes.length) * 100)
          : 0;

        const asistenciasMes = asistenciaRango.filter((a: any) => {
          if (!a.fecha) return false;
          const f = new Date(a.fecha);
          return f >= inicio && f <= fin;
        });
        const asistencia = equipo.length > 0 && asistenciasMes.length > 0
          ? Math.min(100, Math.round((asistenciasMes.length / equipo.length) * 100))
          : 0;

        const solicitudesMes = solicitudes.filter((s: any) => {
          const fecha = s.fecha_solicitud || s.creado_el;
          if (!fecha) return false;
          const f = new Date(fecha);
          return f >= inicio && f <= fin;
        });
        const aprobadas = solicitudesMes.filter((s: any) => s.estado === 'aprobado');
        const satisfaccion = solicitudesMes.length > 0
          ? Math.round((aprobadas.length / solicitudesMes.length) * 100)
          : 0;

        return {
          month: m.label,
          productividad,
          asistencia,
          satisfaccion,
          productividadEquipo: productividad,
        };
      });
      setTendencias(tendenciasCalc);

      const tareasPorMiembro = equipo.map((m: any) => {
        // En Tarea, assignedTo es el ID del Empleado
        const tareasMiembro = tareas.filter((t: any) => t.assignedTo === m.id);
        const completadas = tareasMiembro.filter((t: any) => t.status === 'Completed');
        const vencidas = tareasMiembro.filter((t: any) => t.dueDate && new Date(t.dueDate) < hoy && t.status !== 'Completed');
        const productividad = tareasMiembro.length > 0 ? Math.round((completadas.length / tareasMiembro.length) * 100) : 0;
        const cumplimiento = tareasMiembro.length > 0 ? Math.round(((tareasMiembro.length - vencidas.length) / tareasMiembro.length) * 100) : 0;
        return {
          ...m,
          name: m.nombres, // Empleado usa 'nombres'
          productividad,
          cumplimiento,
          tareasCount: tareasMiembro.length,
        };
      });
      const maxTareas = Math.max(1, ...tareasPorMiembro.map((m: any) => m.tareasCount || 0));
      const stats = tareasPorMiembro.map((m: any) => ({
        ...m,
        colaboracion: Math.round((m.tareasCount / maxTareas) * 100),
      }));
      setMiembrosStats(stats);

      const objetivos = tareas
        .filter((t: any) => t.status !== 'Completed')
        .sort((a: any, b: any) => {
          const fa = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const fb = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return fa - fb;
        })
        .slice(0, 4)
        .map((t: any) => ({
          objetivo: t.title,
          responsable: t.assignedToName || t.assignedTo_data?.email || 'Sin asignar',
          progreso: t.status === 'Completed' ? 100 : t.status === 'In Progress' ? 60 : 20,
        }));
      setObjetivosMes(objetivos);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const totalTareas = tareas.length;
  const completadas = tareas.filter((t: any) => t.status === 'Completed').length;
  const promedioEquipo = miembrosStats.length > 0
    ? Math.round(miembrosStats.reduce((acc: number, m: any) => acc + (m.productividad || 0), 0) / miembrosStats.length)
    : 0;
  const topPerformers = miembrosStats.filter((m: any) => (m.productividad || 0) >= 80).length;

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Desempeño del Equipo</h2>
        <p className="text-slate-500 dark:text-slate-400">Monitorea el rendimiento de tus colaboradores</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: 'Promedio Equipo', valor: `${promedioEquipo}%`, icono: TrendingUp, color: 'from-green-500 to-green-600' },
          { titulo: 'Objetivos Cumplidos', valor: `${completadas}/${totalTareas}`, icono: Target, color: 'from-blue-500 to-blue-600' },
          { titulo: 'Top Performers', valor: `${topPerformers}`, icono: Award, color: 'from-purple-500 to-purple-600' },
          { titulo: 'Miembros', valor: miembrosEquipo.length, icono: Users, color: 'from-orange-500 to-orange-600' },
        ].map((stat, index) => {
          const Icono = stat.icono;
          return (
            <Card key={index}>
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
                <Icono size={24} className="text-white" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stat.valor}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{stat.titulo}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Desempeño Individual">
          <div className="space-y-4">
            {miembrosStats.map((miembro) => (
              <div key={miembro.id} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{miembro.username || miembro.email}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{miembro.email}</p>
                  </div>
                  <span className="text-lg font-bold text-brand-600">
                    {miembro.productividad ?? 0}%
                  </span>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Productividad', value: miembro.productividad ?? 0 },
                    { label: 'Calidad', value: miembro.cumplimiento ?? 0 },
                    { label: 'Colaboración', value: miembro.colaboracion ?? 0 },
                  ].map((metrica) => (
                    <div key={metrica.label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600 dark:text-slate-400">{metrica.label}</span>
                        <span className="text-slate-900 dark:text-white">{metrica.value}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                        <div
                          className="bg-gradient-to-r from-brand-500 to-brand-600 h-1.5 rounded-full"
                          style={{ width: `${metrica.value}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Objetivos del Mes">
          <div className="space-y-4">
            {objetivosMes.length === 0 && (
              <div className="text-sm text-slate-500 dark:text-slate-400">Sin objetivos del mes</div>
            )}
            {objetivosMes.map((obj: any, index: number) => (
              <div key={index} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{obj.objetivo}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{obj.responsable}</p>
                  </div>
                  <span className="text-sm font-bold text-brand-600">{obj.progreso}%</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      obj.progreso === 100 ? 'bg-gradient-to-r from-green-500 to-green-600' :
                      obj.progreso >= 60 ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
                      'bg-gradient-to-r from-orange-500 to-orange-600'
                    }`}
                    style={{ width: `${obj.progreso}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Tendencias de Desempeño - Últimos 6 Meses">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={tendencias} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="productividad" stroke="#10B981" strokeWidth={2} />
              <Line type="monotone" dataKey="asistencia" stroke="#3B82F6" strokeWidth={2} />
              <Line type="monotone" dataKey="satisfaccion" stroke="#8B5CF6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Acciones Rápidas">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button className="w-full justify-start">
            <Award className="mr-2" size={20} />
            Realizar Evaluación
          </Button>
          <Button className="w-full justify-start" variant="outline">
            <Target className="mr-2" size={20} />
            Definir Objetivos
          </Button>
          <Button className="w-full justify-start" variant="outline">
            <BarChart2 className="mr-2" size={20} />
            Ver Reportes
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default DesempenoPage;
