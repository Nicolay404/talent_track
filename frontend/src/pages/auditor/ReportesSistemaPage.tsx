import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FileText, Download, TrendingUp, Users, Building2, Activity } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';

interface ReporteSistema {
  empresasActivas: number;
  empresasInactivas: number;
  totalEmpleados: number;
  empleadosActivos: number;
  solicitudesPendientes: number;
  tareasPendientes: number;
  asistenciaPromedio: number;
  datosActividad: any[];
  datosAsistencia: any[];
}

const ReportesSistemaPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [cargando, establecerCargando] = useState(true);
  const [reporte, establecerReporte] = useState<ReporteSistema | null>(null);

  useEffect(() => {
    cargarReporte();
  }, []);

  const cargarReporte = async () => {
    try {
      establecerCargando(true);
      const data = await serviciosExtendidos.reportes.obtenerGlobales();
      establecerReporte(data);
    } catch (error) {
      console.error('Error al cargar reporte:', error);
    } finally {
      establecerCargando(false);
    }
  };

  // Datos para gráfico de empresas
  const datosEmpresas = [
    { nombre: t('auditor.systemReports.charts.active'), valor: reporte?.empresasActivas || 0, color: '#22c55e' },
    { nombre: t('auditor.systemReports.charts.inactive'), valor: reporte?.empresasInactivas || 0, color: '#ef4444' },
  ];

  // Datos para gráfico de empleados
  const datosEmpleados = [
    { nombre: t('auditor.systemReports.charts.activeEmpl'), valor: reporte?.empleadosActivos || 0, color: '#3b82f6' },
    { nombre: t('auditor.systemReports.charts.inactiveEmpl'), valor: (reporte?.totalEmpleados || 0) - (reporte?.empleadosActivos || 0), color: '#94a3b8' },
  ];

  // Datos para gráfico de actividad mensual
  const datosActividadMensual = reporte?.datosActividad || [];

  // Datos para gráfico de asistencia
  const datosAsistencia = reporte?.datosAsistencia || [];

  const exportarReporte = () => {
    const contenido = `
${t('auditor.systemReports.exportContent.header')} - ${new Date().toLocaleDateString(i18n.language)}
================================================================

${t('auditor.systemReports.exportContent.companies')}
--------
${t('auditor.systemReports.exportContent.companiesActive')}: ${reporte?.empresasActivas}
${t('auditor.systemReports.exportContent.companiesInactive')}: ${reporte?.empresasInactivas}
${t('auditor.systemReports.exportContent.companiesTotal')}: ${(reporte?.empresasActivas || 0) + (reporte?.empresasInactivas || 0)}

${t('auditor.systemReports.exportContent.employees')}
---------
${t('auditor.systemReports.exportContent.employeesTotal')}: ${reporte?.totalEmpleados}
${t('auditor.systemReports.exportContent.employeesActive')}: ${reporte?.empleadosActivos}
${t('auditor.systemReports.exportContent.employeesInactive')}: ${(reporte?.totalEmpleados || 0) - (reporte?.empleadosActivos || 0)}

${t('auditor.systemReports.exportContent.activity')}
---------
${t('auditor.systemReports.exportContent.requests')}: ${reporte?.solicitudesPendientes}
${t('auditor.systemReports.exportContent.tasks')}: ${reporte?.tareasPendientes}
${t('auditor.systemReports.exportContent.attendance')}: ${reporte?.asistenciaPromedio}%

================================================================
${t('auditor.systemReports.exportContent.footer')}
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
          <p className="text-slate-500 dark:text-slate-400">{t('auditor.systemReports.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('auditor.systemReports.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {t('auditor.systemReports.subtitle')}
          </p>
        </div>
        <Button onClick={exportarReporte}>
          <Download size={18} className="mr-2" />
          {t('auditor.systemReports.export')}
        </Button>
      </div>

      {/* Métricas Principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">{t('auditor.systemReports.cards.activeCompanies')}</p>
              <h3 className="text-3xl font-bold">{reporte?.empresasActivas}</h3>
              <p className="text-blue-100 text-xs mt-1">
                {((reporte?.empresasActivas || 0) / ((reporte?.empresasActivas || 0) + (reporte?.empresasInactivas || 1)) * 100).toFixed(0)}{t('auditor.systemReports.cards.percentTotal')}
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
              <p className="text-green-100 text-sm mb-1">{t('auditor.systemReports.cards.activeEmployees')}</p>
              <h3 className="text-3xl font-bold">{reporte?.empleadosActivos}</h3>
              <p className="text-green-100 text-xs mt-1">
                {((reporte?.empleadosActivos || 0) / (reporte?.totalEmpleados || 1) * 100).toFixed(0)}{t('auditor.systemReports.cards.percentTotal')}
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
              <p className="text-yellow-100 text-sm mb-1">{t('auditor.systemReports.cards.pendingRequests')}</p>
              <h3 className="text-3xl font-bold">{reporte?.solicitudesPendientes}</h3>
              <p className="text-yellow-100 text-xs mt-1">{t('auditor.systemReports.cards.attentionRequired')}</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <FileText size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">{t('auditor.systemReports.cards.avgAttendance')}</p>
              <h3 className="text-3xl font-bold">{reporte?.asistenciaPromedio}%</h3>
              <p className="text-purple-100 text-xs mt-1">{t('auditor.systemReports.cards.lastWeek')}</p>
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
        <Card title={t('auditor.systemReports.charts.companiesStatus')}>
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
        <Card title={t('auditor.systemReports.charts.employeesStatus')}>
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
        <Card title={t('auditor.systemReports.charts.monthlyActivity')}>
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
              <Bar dataKey="solicitudes" name={t('auditor.systemReports.charts.requests')} fill="#f59e0b" />
              <Bar dataKey="tareas" name={t('auditor.systemReports.charts.tasks')} fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Asistencia Semanal */}
        <Card title={t('auditor.systemReports.charts.weeklyAttendance')}>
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
                name={t('auditor.systemReports.charts.attendancePct')}
                stroke="#22c55e"
                strokeWidth={3}
                dot={{ fill: '#22c55e', r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Resumen Detallado */}
      <Card title={t('auditor.systemReports.summary.title')}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 size={18} className="text-blue-500" />
              {t('auditor.systemReports.summary.companies')}
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.total')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {(reporte?.empresasActivas || 0) + (reporte?.empresasInactivas || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.active')}</span>
                <span className="font-semibold text-green-600 dark:text-green-400">
                  {reporte?.empresasActivas}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.inactive')}</span>
                <span className="font-semibold text-red-600 dark:text-red-400">
                  {reporte?.empresasInactivas}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Users size={18} className="text-green-500" />
              {t('auditor.systemReports.summary.employees')}
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.total')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {reporte?.totalEmpleados}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.activeEmpl')}</span>
                <span className="font-semibold text-green-600 dark:text-green-400">
                  {reporte?.empleadosActivos}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.inactiveEmpl')}</span>
                <span className="font-semibold text-red-600 dark:text-red-400">
                  {(reporte?.totalEmpleados || 0) - (reporte?.empleadosActivos || 0)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity size={18} className="text-purple-500" />
              {t('auditor.systemReports.summary.activity')}
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.pendingRequests')}</span>
                <span className="font-semibold text-yellow-600 dark:text-yellow-400">
                  {reporte?.solicitudesPendientes}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.pendingTasks')}</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">
                  {reporte?.tareasPendientes}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">{t('auditor.systemReports.summary.avgAttendance')}</span>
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
