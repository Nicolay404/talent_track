import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  CheckSquare, 
  Clock, 
  Calendar, 
  MapPin, 
  Bell, 
  ChevronRight, 
  CheckCircle2,
  AlertCircle,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip as RechartsTooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';
import Card from '../../components/ui/Card';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * DashboardPage (Employee)
 * 
 * Requisitos:
 * - Panel principal del empleado
 * - Reutilizar estilos existentes
 * - Contenido simulado
 * 
 * Idioma: Español (neutro/latinoamérica)
 */

interface Tarea {
  id: string;
  titulo: string;
  fechaVencimiento: string;
  prioridad: 'alta' | 'media' | 'baja';
  completada?: boolean;
}

interface RegistroAsistencia {
  fecha: string;
  entrada: string;
  salida: string;
  horas: string;
  estado: 'puntual' | 'tarde' | 'falta';
}

interface Reunion {
  id: string;
  titulo: string;
  hora: string;
  duracion: string;
  tipo: 'presencial' | 'virtual';
}

interface Notificacion {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: 'info' | 'alerta' | 'exito';
  fecha: string;
}

// Datos para gráficas
const COLORS_ATTENDANCE = ['#10b981', '#ef4444']; // Emerald-500, Red-500
const COLORS_PUNCTUALITY = ['#3b82f6', '#f59e0b']; // Blue-500, Amber-500
const COLORS_TASKS = ['#10b981', '#64748b']; // Emerald-500, Slate-500
const COLORS_REQUESTS = ['#10b981', '#f59e0b', '#ef4444']; // Emerald, Amber, Red

const DashboardEmployee: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const [cargando, setCargando] = useState(true);

  // State for charts (Mock Data with interactivity)
  const [dataAsistencia] = useState([
    { name: 'present', value: 20 },
    { name: 'absent', value: 2 },
  ]);

  const [dataPuntualidad] = useState([
    { name: 'onTime', value: 18 },
    { name: 'late', value: 2 },
  ]);

  const [dataTareas, setDataTareas] = useState([
    { name: 'completed', value: 12 },
    { name: 'pending', value: 5 },
  ]);

  const [dataSolicitudes, setDataSolicitudes] = useState([
    { name: 'approved', value: 3 },
    { name: 'pending', value: 1 },
    { name: 'rejected', value: 0 },
  ]);

  // Lista de tareas (Mock con estado)
  const [tareasPendientes, setTareasPendientes] = useState<Tarea[]>([
    { id: '1', titulo: 'Actualizar información personal', fechaVencimiento: 'Hoy', prioridad: 'alta', completada: false },
    { id: '2', titulo: 'Completar evaluación de desempeño', fechaVencimiento: 'Mañana', prioridad: 'media', completada: false },
    { id: '3', titulo: 'Revisar políticas de seguridad', fechaVencimiento: '15 Ene', prioridad: 'baja', completada: false },
  ]);

  // Derived state for Task Chart
  const totalTasks = dataTareas.reduce((acc, curr) => acc + curr.value, 0);
  const completedTasks = dataTareas.find(d => d.name === 'completed')?.value || 0;
  const taskCompletionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const pendingTaskPercentage = 100 - taskCompletionPercentage;

  // Derived state for Attendance Chart
  const totalAttendance = dataAsistencia.reduce((acc, curr) => acc + curr.value, 0);
  const presentDays = dataAsistencia.find(d => d.name === 'present')?.value || 0;
  const attendancePercentage = totalAttendance > 0 ? Math.round((presentDays / totalAttendance) * 100) : 0;

  // Derived state for Punctuality Chart
  const totalPunctuality = dataPuntualidad.reduce((acc, curr) => acc + curr.value, 0);
  const onTime = dataPuntualidad.find(d => d.name === 'onTime')?.value || 0;
  const late = dataPuntualidad.find(d => d.name === 'late')?.value || 0;
  const punctualityPercentage = totalPunctuality > 0 ? Math.round((onTime / totalPunctuality) * 100) : 0;

  // Handlers for mock interactivity
  const handleMarkTaskCompleted = () => {
    setDataTareas(prev => {
      const completedIndex = prev.findIndex(item => item.name === 'completed');
      const pendingIndex = prev.findIndex(item => item.name === 'pending');
      
      // Only update if there are pending tasks
      if (pendingIndex !== -1 && prev[pendingIndex].value > 0) {
        const newData = [...prev];
        newData[pendingIndex] = { ...newData[pendingIndex], value: newData[pendingIndex].value - 1 };
        newData[completedIndex] = { ...newData[completedIndex], value: newData[completedIndex].value + 1 };
        return newData;
      }
      return prev;
    });
  };

  const handleRequestLeave = () => {
    // Simulate adding a pending request
    setDataSolicitudes(prev => {
      const pendingIndex = prev.findIndex(item => item.name === 'pending');
      if (pendingIndex !== -1) {
        const newData = [...prev];
        newData[pendingIndex] = { ...newData[pendingIndex], value: newData[pendingIndex].value + 1 };
        return newData;
      }
      return prev;
    });
  };

  const toogleTareaCompletada = (id: string) => {
    setTareasPendientes(prev => prev.map(tarea => {
      if (tarea.id === id) {
        return { ...tarea, completada: !tarea.completada };
      }
      return tarea;
    }));
  };

  // Simulación de carga de datos
  useEffect(() => {
    const timer = setTimeout(() => {
      setCargando(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Datos simulados (Mock data)
  const asistenciaReciente: RegistroAsistencia[] = [
    { fecha: t('dashboard.today'), entrada: '08:55 AM', salida: '--:--', horas: '--', estado: 'puntual' },
    { fecha: t('date.yesterday'), entrada: '09:05 AM', salida: '06:05 PM', horas: '8h 00m', estado: 'tarde' },
    { fecha: t('employeeDashboard.mockData.dateJan07'), entrada: '08:45 AM', salida: '06:00 PM', horas: '8h 15m', estado: 'puntual' },
  ];

  const reunionesHoy: Reunion[] = [
    { id: '1', titulo: t('employeeDashboard.mockData.meetingDaily'), hora: '10:00 AM', duracion: '30 min', tipo: 'virtual' },
    { id: '2', titulo: t('employeeDashboard.mockData.meetingReview'), hora: '03:00 PM', duracion: '1h', tipo: 'presencial' },
  ];

  const notificaciones: Notificacion[] = [
    { id: '1', titulo: t('employeeDashboard.mockData.notifDocTitle'), mensaje: t('employeeDashboard.mockData.notifDocMsg'), tipo: 'info', fecha: t('employeeDashboard.mockData.timeAgo2h') },
    { id: '2', titulo: t('employeeDashboard.mockData.notifReminderTitle'), mensaje: t('employeeDashboard.mockData.notifReminderMsg'), tipo: 'alerta', fecha: t('employeeDashboard.mockData.timeAgo5h') },
  ];

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-500">{t('employeeDashboard.loading')}</p>
        </div>
      </div>
    );
  }

  // Componentes auxiliares para mantener el código limpio
  const PrioridadBadge = ({ prioridad }: { prioridad: Tarea['prioridad'] }) => {
    const colores = {
      alta: 'bg-red-100 text-red-700',
      media: 'bg-amber-100 text-amber-700',
      baja: 'bg-blue-100 text-blue-700',
    };
    
    // Mapeo seguro para las claves de traducción
    const translationKey = prioridad === 'alta' ? 'high' : prioridad === 'media' ? 'medium' : 'low';
    
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colores[prioridad]}`}>
        {t(`priority.${translationKey}`)}
      </span>
    );
  };

  const EstadoAsistenciaBadge = ({ estado }: { estado: RegistroAsistencia['estado'] }) => {
    const colores = {
      puntual: 'bg-emerald-100 text-emerald-700',
      tarde: 'bg-amber-100 text-amber-700',
      falta: 'bg-red-100 text-red-700',
    };
    
    const translationKey = estado === 'puntual' ? 'punctual' : estado === 'tarde' ? 'late' : 'absent';
    
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colores[estado]}`}>
        {t(`attendanceStatus.${translationKey}`)}
      </span>
    );
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('employeeDashboard.title')}</h1>
          <p className="text-slate-500 mt-1">{t('employeeDashboard.welcomeSub', { name: usuario?.first_name || 'Empleado' })}</p>
        </div>
        
        <button 
          onClick={() => navigate('/empleado/asistencia')}
          className="inline-flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          <Clock size={16} />
          {t('employeeDashboard.registerAttendance')}
        </button>
      </div>

      {/* Sección de Estadísticas (Gráficas) */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
          <PieChartIcon className="text-slate-500" size={20} />
          {t('charts.title')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Gráfica 1: Asistencia Mensual */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{t('charts.monthlyAttendance')}</h3>
            <div className="h-40 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dataAsistencia}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {dataAsistencia.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_ATTENDANCE[index % COLORS_ATTENDANCE.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const key = payload[0].name;
                        return (
                          <div className="bg-white p-2 border border-slate-200 rounded shadow-lg text-xs">
                            <p className="font-semibold text-slate-800">
                              {t(`charts.attendance.${key}`)}: {payload[0].value}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                 <span className="text-xl font-bold text-slate-800">{attendancePercentage}%</span>
              </div>
            </div>
            <div className="mt-2 flex justify-center gap-4 text-xs text-slate-500 mb-4">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                {t('charts.attendance.present')}
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                {t('charts.attendance.absent')}
              </div>
            </div>
            <button 
              onClick={() => navigate('/empleado/asistencia')}
              className="w-full mt-auto py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
               <Clock size={14} />
               {t('charts.actions.registerAttendance')}
            </button>
          </Card>

          {/* Gráfica 2: Puntualidad */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{t('charts.punctuality')}</h3>
            <div className="h-40 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dataPuntualidad}
                    cx="50%"
                    cy="50%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={0}
                    dataKey="value"
                  >
                    {dataPuntualidad.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_PUNCTUALITY[index % COLORS_PUNCTUALITY.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const key = payload[0].name;
                        return (
                          <div className="bg-white p-2 border border-slate-200 rounded shadow-lg text-xs">
                            <p className="font-semibold text-slate-800">
                              {t(`charts.punctualityLegend.${key}`)}: {payload[0].value}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none mt-8">
                 <span className="text-xl font-bold text-slate-800">{punctualityPercentage}%</span>
              </div>
            </div>
            <div className="mt-2 flex justify-center gap-4 text-xs text-slate-500 mb-4">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                {t('charts.punctualityLegend.onTime')}
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                {t('charts.punctualityLegend.late')}
              </div>
            </div>
            <button 
              onClick={() => navigate('/empleado/asistencia')}
              className="w-full mt-auto py-2 px-4 text-blue-600 hover:text-blue-800 text-xs font-semibold hover:bg-blue-50 rounded-lg transition-colors flex items-center justify-center group"
              title={t('charts.actions.viewDetails')}
            >
               {t('charts.actions.viewDetails')}
               <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </button>
          </Card>

          {/* Gráfica 3: Progreso de Tareas */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{t('charts.taskProgress')}</h3>
            <div className="flex flex-col h-40 justify-center gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">{t('charts.tasks.completed')}</span>
                  <span className="font-bold text-emerald-600">{taskCompletionPercentage}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div className="bg-emerald-500 h-2.5 rounded-full" style={{ width: `${taskCompletionPercentage}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600">{t('charts.tasks.pending')}</span>
                  <span className="font-bold text-slate-500">{pendingTaskPercentage}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div className="bg-slate-400 h-2.5 rounded-full" style={{ width: `${pendingTaskPercentage}%` }}></div>
                </div>
              </div>
            </div>
            <button 
              onClick={handleMarkTaskCompleted}
              className="w-full mt-4 py-2 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 active:scale-95 transform"
            >
               <CheckCircle2 size={14} />
               {t('charts.actions.markCompleted')}
            </button>
          </Card>

          {/* Gráfica 4: Solicitudes */}
          <Card>
            <h3 className="text-sm font-semibold text-slate-700 mb-4">{t('charts.requests')}</h3>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataSolicitudes}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" hide />
                  <YAxis hide />
                  <RechartsTooltip 
                    cursor={{fill: 'transparent'}}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-white p-2 border border-slate-200 rounded shadow-lg text-xs">
                            <p className="font-semibold">{t(`charts.requestsLegend.${payload[0].payload.name}`)}: {payload[0].value}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {dataSolicitudes.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_REQUESTS[index % COLORS_REQUESTS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex justify-center gap-2 text-[10px] text-slate-500 overflow-hidden mb-4">
               {/* Leyenda manual pequeña */}
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div>{t('charts.requestsLegend.approved')}</span>
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div>{t('charts.requestsLegend.pending')}</span>
               <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div>{t('charts.requestsLegend.rejected')}</span>
            </div>
            <button 
               onClick={handleRequestLeave}
               className="w-full mt-auto py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 active:scale-95 transform"
            >
               {t('charts.actions.requestLeave')}
            </button>
          </Card>
        </div>
      </div>

      {/* Grid Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Columna Izquierda (2/3 ancho) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* 2) Resumen de Asistencia */}
          <Card>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Clock className="text-slate-500" size={20} />
              {t('employeeDashboard.attendanceSummary')}
            </h2>
            <div className="p-4 bg-blue-50 rounded-lg flex items-start gap-3 border border-blue-100">
              <Clock className="text-blue-600 shrink-0 mt-0.5" size={20} />
              <div className="text-blue-900">
                <span className="font-semibold block mb-1 text-lg">{t('employeeDashboard.myAttendance')}</span> 
                {t('employeeDashboard.monthlySummary', { percent: attendancePercentage, late: late })}
              </div>
            </div>
          </Card>

          {/* 3) Registro / rol de asistencias */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="text-slate-500" size={20} />
                {t('employeeDashboard.attendanceLog')}
              </h2>
              <div className="flex gap-2">
                <button 
                  className="text-sm bg-white border border-slate-200 text-slate-600 px-3 py-1 rounded-md font-medium hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  title={t('charts.actions.downloadReport')}
                >
                  {t('charts.actions.downloadReport')}
                </button>
                <button 
                  onClick={() => navigate('/empleado/asistencia')}
                  className="text-sm text-blue-600 font-medium hover:underline flex items-center"
                >
                  {t('employeeDashboard.viewHistory')} <ChevronRight size={16} />
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">{t('common.date')}</th>
                    <th className="px-4 py-3">{t('attendance.checkIn')}</th>
                    <th className="px-4 py-3">{t('attendance.checkOut')}</th>
                    <th className="px-4 py-3">{t('attendance.workedHours')}</th>
                    <th className="px-4 py-3">{t('common.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {asistenciaReciente.map((registro, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900">{registro.fecha}</td>
                      <td className="px-4 py-3 text-slate-600">{registro.entrada}</td>
                      <td className="px-4 py-3 text-slate-600">{registro.salida}</td>
                      <td className="px-4 py-3 text-slate-600">{registro.horas}</td>
                      <td className="px-4 py-3">
                        <EstadoAsistenciaBadge estado={registro.estado} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* 1) Tareas Pendientes */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckSquare className="text-slate-500" size={20} />
                {t('employeeDashboard.pendingTasks')}
              </h2>
              <button 
                onClick={() => navigate('/empleado/tareas')} 
                className="text-sm text-blue-600 font-medium hover:underline flex items-center"
              >
                {t('employeeDashboard.viewAll')} <ChevronRight size={16} />
              </button>
            </div>

            <div className="space-y-3">
              {tareasPendientes.map((tarea) => (
                <div 
                  key={tarea.id} 
                  className={`flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer group ${
                    tarea.completada 
                      ? 'bg-slate-50 border-slate-100 opacity-60' 
                      : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                  }`}
                  onClick={() => toogleTareaCompletada(tarea.id)}
                >
                  <div className="mt-0.5">
                    <div 
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                        tarea.completada 
                          ? 'bg-emerald-500 border-emerald-500 text-white' 
                          : 'border-slate-300 group-hover:border-slate-400 text-transparent'
                      }`}
                    >
                      <CheckCircle2 size={14} fill="currentColor" className={tarea.completada ? 'text-white' : 'opacity-0'} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate transition-colors ${
                      tarea.completada ? 'text-slate-500 line-through' : 'text-slate-900'
                    }`}>
                      {/* Aquí usamos traducciones mockeadas pero simulando datos reales */}
                      {tarea.titulo === 'Actualizar información personal' ? t('employeeDashboard.mockData.taskUpdateInfo') :
                       tarea.titulo === 'Completar evaluación de desempeño' ? t('employeeDashboard.mockData.taskPerformance') :
                       t('employeeDashboard.mockData.taskSecurity')}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} /> {t('employeeDashboard.due', { date: tarea.fechaVencimiento === 'Hoy' ? t('dashboard.today') : tarea.fechaVencimiento === 'Mañana' ? t('dashboard.tomorrow') : tarea.fechaVencimiento })}
                      </span>
                      <PrioridadBadge prioridad={tarea.prioridad} />
                    </div>
                  </div>
                  {!tarea.completada && (
                    <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-500" />
                  )}
                </div>
              ))}
            </div>
          </Card>

        </div>

        {/* Columna Derecha (1/3 ancho) */}
        <div className="space-y-6">

          {/* Reuniones */}
          <Card>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Calendar className="text-slate-500" size={20} />
              {t('employeeDashboard.todaysMeetings')}
            </h2>
            <div className="space-y-4">
              {reunionesHoy.map((reunion) => (
                <div key={reunion.id} className="flex gap-3 relative pl-4 border-l-2 border-slate-200">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900">{reunion.titulo}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <Clock size={12} /> {reunion.hora} ({reunion.duracion})
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <MapPin size={12} /> {reunion.tipo === 'presencial' ? t('meetingType.office') : t('meetingType.virtual')}
                    </div>
                  </div>
                </div>
              ))}
              
              {reunionesHoy.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">{t('employeeDashboard.noMeetings')}</p>
              )}
            </div>
          </Card>

          {/* Notificaciones Importantes */}
          <Card>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Bell className="text-slate-500" size={20} />
              {t('employeeDashboard.notifications')}
            </h2>
            <div className="space-y-4">
              {notificaciones.map((notificacion) => (
                <div key={notificacion.id} className="flex gap-3">
                  <div className={`shrink-0 mt-0.5 ${
                    notificacion.tipo === 'info' ? 'text-blue-500' :
                    notificacion.tipo === 'alerta' ? 'text-amber-500' : 'text-emerald-500'
                  }`}>
                    {notificacion.tipo === 'alerta' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{notificacion.titulo}</h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{notificacion.mensaje}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block uppercase tracking-wide">{notificacion.fecha}</span>
                  </div>
                </div>
              ))}
            </div>
            
            <button className="w-full mt-4 text-xs font-semibold text-slate-600 hover:text-slate-900 text-center py-2 border-t border-slate-100">
              {t('employeeDashboard.viewAllNotifications')}
            </button>
          </Card>

          {/* Enlaces Rápidos (Atajos) */}
          <Card>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-3">{t('employeeDashboard.quickAccess.title')}</h2>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => navigate('/empleado/solicitudes')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.requestLeave')}
              </button>
              <button onClick={() => navigate('/empleado/documentos')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.myDocuments')}
              </button>
              <button onClick={() => navigate('/empleado/desempeno')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.myGoals')}
              </button>
              <button onClick={() => navigate('/perfil')} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 text-center transition-colors">
                {t('employeeDashboard.quickAccess.myProfile')}
              </button>
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
};

export default DashboardEmployee;
