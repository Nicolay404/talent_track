import React, { useState, useEffect } from 'react';
import { BarChart2, Download, TrendingUp, Users, Calendar, FileText, DollarSign, Clock } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';
import reportsService, { DashboardStats, WeeklyAttendance, SolicitudStats } from '../../services/rrhh/reports.service';

const ReportesPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    total_empleados: 0,
    asistencia_promedio: 0,
    solicitudes_pendientes: 0,
    rotacion: 0
  });
  const [asistenciaSemanal, setAsistenciaSemanal] = useState<WeeklyAttendance[]>([]);
  const [solicitudesStats, setSolicitudesStats] = useState<SolicitudStats[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [kpis, weekly, requests] = await Promise.all([
        reportsService.getDashboardStats(),
        reportsService.getWeeklyAttendance(),
        reportsService.getSolicitudesStats(),
      ]);
      setStats(kpis);
      setAsistenciaSemanal(weekly);
      setSolicitudesStats(requests);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const handleDescargarReporte = async (titulo: string) => {
    try {
      const typeMap: Record<string, string> = {
        'Reporte de Asistencia': 'asistencia',
        'Reporte de Nómina': 'nomina',
        'Reporte de Desempeño': 'desempeno',
        'Reporte de Permisos': 'permisos',
        'Reporte de Rotación': 'rotacion',
      };
      const type = typeMap[titulo] || 'asistencia';
      await reportsService.downloadReport(type);
    } catch (error) {
      console.error('Error al descargar reporte:', error);
      alert('Error al generar el reporte.');
    }
  };

  const reportesDisponibles = [
    {
      titulo: 'Reporte de Asistencia',
      descripcion: 'Análisis detallado de asistencia del mes',
      icono: Clock,
      color: 'from-blue-500 to-blue-600',
      periodo: 'Enero 2025',
    },
    {
      titulo: 'Reporte de Nómina',
      descripcion: 'Resumen de pagos y deducciones',
      icono: DollarSign,
      color: 'from-green-500 to-green-600',
      periodo: 'Enero 2025',
    },
    {
      titulo: 'Reporte de Desempeño',
      descripcion: 'Evaluaciones y KPIs del equipo',
      icono: TrendingUp,
      color: 'from-purple-500 to-purple-600',
      periodo: 'Q4 2024',
    },
    {
      titulo: 'Reporte de Permisos',
      descripcion: 'Análisis de solicitudes y ausencias',
      icono: Calendar,
      color: 'from-orange-500 to-orange-600',
      periodo: 'Enero 2025',
    },
    {
      titulo: 'Reporte de Rotación',
      descripcion: 'Análisis de altas y bajas de personal',
      icono: Users,
      color: 'from-red-500 to-red-600',
      periodo: '2024',
    },
    {
      titulo: 'Reporte de Capacitaciones',
      descripcion: 'Seguimiento de formación y desarrollo',
      icono: FileText,
      color: 'from-indigo-500 to-indigo-600',
      periodo: '2024',
    },
  ];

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
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Centro de Reportes</h2>
        <p className="text-slate-500 dark:text-slate-400">Genera y consulta reportes del sistema</p>
      </div>

      {/* Estadísticas clave */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: 'Empleados Activos', valor: stats.total_empleados, icono: Users, color: 'from-blue-500 to-blue-600' },
          { titulo: 'Asistencia Promedio', valor: `${stats.asistencia_promedio}%`, icono: Clock, color: 'from-green-500 to-green-600' },
          { titulo: 'Solicitudes Pendientes', valor: stats.solicitudes_pendientes, icono: Calendar, color: 'from-orange-500 to-orange-600' },
          { titulo: 'Rotación Mensual', valor: `${stats.rotacion}%`, icono: TrendingUp, color: 'from-purple-500 to-purple-600' },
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

      {/* Reportes disponibles */}
      <Card title="Reportes Disponibles">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportesDisponibles.map((reporte, index) => {
            const Icono = reporte.icono;
            return (
              <div key={index} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:shadow-lg transition-shadow">
                <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${reporte.color} flex items-center justify-center mb-4`}>
                  <Icono size={24} className="text-white" />
                </div>
                <h4 className="font-semibold text-slate-900 dark:text-white mb-2">{reporte.titulo}</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">{reporte.descripcion}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-500">{reporte.periodo}</span>
                  <Button size="sm" onClick={() => handleDescargarReporte(reporte.titulo)}>
                    <Download size={14} className="mr-1" />
                    Descargar
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Resumen de asistencia */}
      <Card title="Resumen de Asistencia - Últimos 7 Días">
        <div className="space-y-3">
          {asistenciaSemanal.length === 0 ? (
            <p className="text-center text-slate-500 py-4">No hay registros recientes</p>
          ) : (
            asistenciaSemanal.map((dia, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <span className="font-medium text-slate-900 dark:text-white">{dia.dia}</span>
                <div className="flex gap-4 text-sm">
                  <span className="text-green-600 dark:text-green-400">✓ {dia.asistencias} presentes</span>
                  <span className="text-red-600 dark:text-red-400">✗ {dia.ausencias} ausencias</span>
                  <span className="text-orange-600 dark:text-orange-400">⚠ {dia.tardanzas} tardanzas</span>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Resumen de solicitudes */}
      <Card title="Resumen de Solicitudes por Tipo">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {solicitudesStats.length === 0 ? (
            <p className="col-span-full text-center text-slate-500 py-4">No hay datos de solicitudes</p>
          ) : (
            solicitudesStats.map((tipo, index) => (
              <div key={index} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <h4 className="font-semibold text-slate-900 dark:text-white mb-3">{tipo.tipo}</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Total:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{tipo.cantidad}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600 dark:text-green-400">Aprobadas:</span>
                    <span className="font-semibold">{tipo.aprobadas}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-orange-600 dark:text-orange-400">Pendientes:</span>
                    <span className="font-semibold">{tipo.pendientes}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Gráfico placeholder */}
      <Card title="Tendencias Mensuales">
        <div className="h-64 flex items-center justify-center text-slate-400">
          <BarChart2 size={48} className="mr-4" />
          <p>Gráfico de tendencias mensuales (implementar con recharts)</p>
        </div>
      </Card>
    </div>
  );
};

export default ReportesPage;
