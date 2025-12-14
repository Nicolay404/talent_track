import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FileText, Download, TrendingUp, Users, Building2, Activity } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

interface ReporteSistema {
  empresasActivas: number;
  empresasInactivas: number;
  totalEmpleados: number;
  empleadosActivos: number;
  solicitudesPendientes: number;
  tareasPendientes: number;
  asistenciaPromedio: number;
}

const ReportesSistemaPage: React.FC = () => {
  const [cargando, establecerCargando] = useState(true);
  const [reporte, establecerReporte] = useState<ReporteSistema | null>(null);

  useEffect(() => {
    cargarReporte();
  }, []);

  const cargarReporte = async () => {
    try {
      establecerCargando(true);
      // Simulación de datos - en producción vendría de serviciosAPI.reportes.obtenerReporteSistema()
      const datosMock: ReporteSistema = {
        empresasActivas: 12,
        empresasInactivas: 3,
        totalEmpleados: 285,
        empleadosActivos: 267,
        solicitudesPendientes: 18,
        tareasPendientes: 42,
        asistenciaPromedio: 92.5,
      };
      establecerReporte(datosMock);
    } catch (error) {
      console.error('Error al cargar reporte:', error);
    } finally {
      establecerCargando(false);
    }
  };

  // Datos para gráfico de empresas
  const datosEmpresas = [
    { nombre: 'Activas', valor: reporte?.empresasActivas || 0, color: '#22c55e' },
    { nombre: 'Inactivas', valor: reporte?.empresasInactivas || 0, color: '#ef4444' },
  ];

  // Datos para gráfico de empleados
  const datosEmpleados = [
    { nombre: 'Activos', valor: reporte?.empleadosActivos || 0, color: '#3b82f6' },
    { nombre: 'Inactivos', valor: (reporte?.totalEmpleados || 0) - (reporte?.empleadosActivos || 0), color: '#94a3b8' },
  ];

  // Datos para gráfico de actividad mensual
  const datosActividadMensual = [
    { mes: 'Ene', solicitudes: 45, tareas: 120 },
    { mes: 'Feb', solicitudes: 52, tareas: 135 },
    { mes: 'Mar', solicitudes: 48, tareas: 142 },
    { mes: 'Abr', solicitudes: 61, tareas: 158 },
    { mes: 'May', solicitudes: 55, tareas: 149 },
    { mes: 'Jun', solicitudes: 58, tareas: 167 },
  ];

  // Datos para gráfico de asistencia
  const datosAsistencia = [
    { dia: 'Lun', asistencia: 95 },
    { dia: 'Mar', asistencia: 93 },
    { dia: 'Mié', asistencia: 91 },
    { dia: 'Jue', asistencia: 94 },
    { dia: 'Vie', asistencia: 88 },
  ];

  const exportarReporte = () => {
    const contenido = `
REPORTE DEL SISTEMA - ${new Date().toLocaleDateString('es-EC')}
================================================================

EMPRESAS
--------
Empresas Activas: ${reporte?.empresasActivas}
Empresas Inactivas: ${reporte?.empresasInactivas}
Total Empresas: ${(reporte?.empresasActivas || 0) + (reporte?.empresasInactivas || 0)}

EMPLEADOS
---------
Total Empleados: ${reporte?.totalEmpleados}
Empleados Activos: ${reporte?.empleadosActivos}
Empleados Inactivos: ${(reporte?.totalEmpleados || 0) - (reporte?.empleadosActivos || 0)}

ACTIVIDAD
---------
Solicitudes Pendientes: ${reporte?.solicitudesPendientes}
Tareas Pendientes: ${reporte?.tareasPendientes}
Asistencia Promedio: ${reporte?.asistenciaPromedio}%

================================================================
Generado automáticamente por TalentTrack
    `;

    const blob = new Blob([contenido], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-sistema-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando reportes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Reportes del Sistema</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Análisis y métricas del sistema completo
          </p>
        </div>
        <Button onClick={exportarReporte}>
          <Download size={18} className="mr-2" />
          Exportar Reporte
        </Button>
      </div>

      {/* Métricas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Empresas Activas</p>
              <h3 className="text-3xl font-bold">{reporte?.empresasActivas}</h3>
              <p className="text-blue-100 text-xs mt-1">
                {((reporte?.empresasActivas || 0) / ((reporte?.empresasActivas || 0) + (reporte?.empresasInactivas || 1)) * 100).toFixed(0)}% del total
              </p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Building2 size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Empleados Activos</p>
              <h3 className="text-3xl font-bold">{reporte?.empleadosActivos}</h3>
              <p className="text-green-100 text-xs mt-1">
                {((reporte?.empleadosActivos || 0) / (reporte?.totalEmpleados || 1) * 100).toFixed(0)}% del total
              </p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Users size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm mb-1">Solicitudes Pendientes</p>
              <h3 className="text-3xl font-bold">{reporte?.solicitudesPendientes}</h3>
              <p className="text-yellow-100 text-xs mt-1">Requieren atención</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <FileText size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">Asistencia Promedio</p>
              <h3 className="text-3xl font-bold">{reporte?.asistenciaPromedio}%</h3>
              <p className="text-purple-100 text-xs mt-1">Última semana</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <TrendingUp size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Estado de Empresas */}
        <Card title="Estado de Empresas">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={datosEmpresas}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry: any) => `${entry.nombre}: ${entry.valor}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="valor"
              >
                {datosEmpresas.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* Estado de Empleados */}
        <Card title="Estado de Empleados">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={datosEmpleados}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry: any) => `${entry.nombre}: ${entry.valor}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="valor"
              >
                {datosEmpleados.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* Actividad Mensual */}
        <Card title="Actividad Mensual">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={datosActividadMensual}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis dataKey="mes" className="text-slate-600 dark:text-slate-300" />
              <YAxis className="text-slate-600 dark:text-slate-300" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgb(30 41 59)', 
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: 'white'
                }}
              />
              <Legend />
              <Bar dataKey="solicitudes" name="Solicitudes" fill="#f59e0b" />
              <Bar dataKey="tareas" name="Tareas" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Asistencia Semanal */}
        <Card title="Asistencia Semanal (%)">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={datosAsistencia}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis dataKey="dia" className="text-slate-600 dark:text-slate-300" />
              <YAxis domain={[80, 100]} className="text-slate-600 dark:text-slate-300" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgb(30 41 59)', 
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: 'white'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="asistencia" 
                name="% Asistencia" 
                stroke="#22c55e" 
                strokeWidth={3}
                dot={{ fill: '#22c55e', r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Resumen Detallado */}
      <Card title="Resumen Detallado">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 size={18} className="text-blue-500" />
              Empresas
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Total:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {(reporte?.empresasActivas || 0) + (reporte?.empresasInactivas || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Activas:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">
                  {reporte?.empresasActivas}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Inactivas:</span>
                <span className="font-semibold text-red-600 dark:text-red-400">
                  {reporte?.empresasInactivas}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Users size={18} className="text-green-500" />
              Empleados
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Total:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {reporte?.totalEmpleados}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Activos:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">
                  {reporte?.empleadosActivos}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Inactivos:</span>
                <span className="font-semibold text-red-600 dark:text-red-400">
                  {(reporte?.totalEmpleados || 0) - (reporte?.empleadosActivos || 0)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity size={18} className="text-purple-500" />
              Actividad
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Solicitudes Pendientes:</span>
                <span className="font-semibold text-yellow-600 dark:text-yellow-400">
                  {reporte?.solicitudesPendientes}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Tareas Pendientes:</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">
                  {reporte?.tareasPendientes}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Asistencia Promedio:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">
                  {reporte?.asistenciaPromedio}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ReportesSistemaPage;
