import React, { useState, useEffect } from 'react';
import { TrendingUp, Target, Award, Users, BarChart2, DownloadCloud } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  AreaChart,
  Area,
} from 'recharts';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';

const DesempenoPage: React.FC = () => {
  const [miembrosEquipo, setMiembrosEquipo] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [asistenciaHoy, setAsistenciaHoy] = useState<any[]>([]);
  const [tareasVencidas, setTareasVencidas] = useState<any[]>([]);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const usuarios = await serviciosAPI.usuarios.listarUsuarios();
      // Simular equipo del manager (filtrar por rol empleado)
      const equipo = usuarios.filter((u: any) => u.roles?.some((r: any) => r.nombre === 'empleado'));
      setMiembrosEquipo(equipo.slice(0, 5));
      // Cargar asistencia del día
      try {
        const hoy = new Date().toISOString().split('T')[0];
        const registros = await serviciosAPI.asistencia.listarRegistros({ fechaInicio: hoy, fechaFin: hoy });
        setAsistenciaHoy(registros);
      } catch (e) {
        console.warn('No se pudo cargar asistencia:', e);
      }
      // Cargar tareas y filtrar vencidas
      try {
        const tareas = await serviciosAPI.tareas.listarTareas();
        const hoyDate = new Date();
        const vencidas = tareas.filter((t: any) => t.dueDate && new Date(t.dueDate) < hoyDate && t.status !== 'Completed');
        setTareasVencidas(vencidas);
      } catch (e) {
        console.warn('No se pudieron cargar tareas:', e);
      }
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const exportReport = () => {
    const rows: string[] = [];
    rows.push(['Empleado', 'Email', 'AsistenciaHoy', 'TareasVencidas'].join(','));
    miembrosEquipo.forEach((m, idx) => {
      const asist = asistenciaHoy.find(a => a.userId === m.id) ? 'Presente' : 'Ausente';
      const tareas = tareasVencidas.filter((t: any) => t.assignedTo === m.id).length;
      rows.push([`${m.first_name || m.username || m.email}`, m.email || '', asist, String(tareas)].join(','));
    });
    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_desempeno_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Datos de ejemplo para los últimos 6 meses
  const sampleTrends = (() => {
    const months = [] as string[];
    const labels = ['Ago', 'Sep', 'Oct', 'Nov', 'Dic', 'Ene'];
    for (let i = 0; i < 6; i++) months.push(labels[i]);
    return months.map((m, idx) => ({
      month: m,
      productividad: 70 + idx * 3 + (idx % 2 === 0 ? 5 : 0),
      asistencia: 85 + idx * 1,
      satisfaccion: 65 + idx * 4,
      productividadEquipo: 60 + idx * 6,
    }));
  })();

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

      {/* Estadísticas del equipo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: 'Promedio Equipo', valor: '87%', icono: TrendingUp, color: 'from-green-500 to-green-600' },
          { titulo: 'Objetivos Cumplidos', valor: '12/15', icono: Target, color: 'from-blue-500 to-blue-600' },
          { titulo: 'Top Performers', valor: '3', icono: Award, color: 'from-purple-500 to-purple-600' },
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
        {/* Miembros del equipo */}
        <Card title="Desempeño Individual">
          <div className="space-y-4">
            {miembrosEquipo.map((miembro, index) => (
              <div key={miembro.id} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{miembro.username}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{miembro.email}</p>
                  </div>
                  <span className="text-lg font-bold text-brand-600">
                    {90 - index * 5}%
                  </span>
                </div>
                <div className="space-y-2">
                  {['Productividad', 'Calidad', 'Colaboración'].map((metrica) => (
                    <div key={metrica}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600 dark:text-slate-400">{metrica}</span>
                        <span className="text-slate-900 dark:text-white">{90 - index * 3}%</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                        <div 
                          className="bg-gradient-to-r from-brand-500 to-brand-600 h-1.5 rounded-full"
                          style={{ width: `${90 - index * 3}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Objetivos del equipo */}
        <Card title="Objetivos del Mes">
          <div className="space-y-4">
            {[
              { objetivo: 'Completar proyecto Alpha', responsable: 'Carlos Ruiz', progreso: 85 },
              { objetivo: 'Capacitación en ventas', responsable: 'Elena Rodríguez', progreso: 60 },
              { objetivo: 'Optimizar procesos', responsable: 'Miguel López', progreso: 100 },
              { objetivo: 'Implementar nuevo CRM', responsable: 'Equipo completo', progreso: 45 },
            ].map((obj, index) => (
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

      {/* Tendencias */}
      <Card title="Tendencias de Desempeño - Últimos 6 Meses">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sampleTrends} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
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

      {/* Acciones rápidas */}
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
