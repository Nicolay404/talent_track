import React, { useState, useEffect } from 'react';
import { BarChart2, Download, TrendingUp, Users, Calendar, FileText, DollarSign, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import reportsService, { DashboardStats, WeeklyAttendance, SolicitudStats } from '../../services/rrhh/reports.service';

const ReportesPage: React.FC = () => {
  const { t } = useTranslation();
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
      // Map translated titles back to internal keys if needed, or better yet, use a key based approach.
      // But for now, we'll try to map based on known values or pass a distinct ID.
      // Since the original code mapped from Title -> Type, and now Title is translated...
      // A better way is to store the type in the report object.

      const type = titulo; // Check below in reportesDisponibles for the passed value.
      await reportsService.downloadReport(type);
    } catch (error) {
      console.error('Error al descargar reporte:', error);
      alert(t('rrhh.reports.errorDownload'));
    }
  };

  const reportesDisponibles = [
    {
      id: 'asistencia',
      titulo: 'rrhh.reports.types.attendance.title',
      descripcion: 'rrhh.reports.types.attendance.description',
      icono: Clock,
      color: 'from-blue-500 to-blue-600',
      periodo: 'Enero 2025', // This should probably be dynamic or translated if it was static text
    },
    {
      id: 'nomina',
      titulo: 'rrhh.reports.types.payroll.title',
      descripcion: 'rrhh.reports.types.payroll.description',
      icono: DollarSign,
      color: 'from-green-500 to-green-600',
      periodo: 'Enero 2025',
    },
    {
      id: 'desempeno',
      titulo: 'rrhh.reports.types.performance.title',
      descripcion: 'rrhh.reports.types.performance.description',
      icono: TrendingUp,
      color: 'from-purple-500 to-purple-600',
      periodo: 'Q4 2024',
    },
    {
      id: 'permisos',
      titulo: 'rrhh.reports.types.leave.title',
      descripcion: 'rrhh.reports.types.leave.description',
      icono: Calendar,
      color: 'from-orange-500 to-orange-600',
      periodo: 'Enero 2025',
    },
    {
      id: 'rotacion',
      titulo: 'rrhh.reports.types.turnover.title',
      descripcion: 'rrhh.reports.types.turnover.description',
      icono: Users,
      color: 'from-red-500 to-red-600',
      periodo: '2024',
    },
    {
      id: 'capacitaciones', // Assuming this maps to something, though original code didn't have it in the map, so it might default to 'asistencia'. 
      // Original map: 'Reporte de Capacitaciones' was NOT in the map, so it defaulted to 'asistencia'.
      // I should check if reportsService handles 'capacitaciones' or 'training'.
      titulo: 'rrhh.reports.types.training.title',
      descripcion: 'rrhh.reports.types.training.description',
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
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('rrhh.reports.title')}</h2>
        <p className="text-slate-500 dark:text-slate-400">{t('rrhh.reports.subtitle')}</p>
      </div>

      {/* Estadísticas clave */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: t('rrhh.reports.stats.activeEmployees'), valor: stats.total_empleados, icono: Users, color: 'from-blue-500 to-blue-600' },
          { titulo: t('rrhh.reports.stats.avgAttendance'), valor: `${stats.asistencia_promedio}%`, icono: Clock, color: 'from-green-500 to-green-600' },
          { titulo: t('rrhh.reports.stats.pendingRequests'), valor: stats.solicitudes_pendientes, icono: Calendar, color: 'from-orange-500 to-orange-600' },
          { titulo: t('rrhh.reports.stats.monthlyRotation'), valor: `${stats.rotacion}%`, icono: TrendingUp, color: 'from-purple-500 to-purple-600' },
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
      <Card title={t('rrhh.reports.availableReports')}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reportesDisponibles.map((reporte, index) => {
            const Icono = reporte.icono;
            return (
              <div key={index} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:shadow-lg transition-shadow">
                <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${reporte.color} flex items-center justify-center mb-4`}>
                  <Icono size={24} className="text-white" />
                </div>
                <h4 className="font-semibold text-slate-900 dark:text-white mb-2">{t(reporte.titulo)}</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">{t(reporte.descripcion)}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-500">{reporte.periodo}</span>
                  <Button size="sm" onClick={() => handleDescargarReporte(reporte.id)}>
                    <Download size={14} className="mr-1" />
                    {t('rrhh.reports.download')}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Resumen de asistencia */}
      <Card title={t('rrhh.reports.attendanceSummary')}>
        <div className="space-y-3">
          {asistenciaSemanal.length === 0 ? (
            <p className="text-center text-slate-500 py-4">{t('rrhh.reports.noRecentRecords')}</p>
          ) : (
            asistenciaSemanal.map((dia, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <span className="font-medium text-slate-900 dark:text-white">{dia.dia}</span>
                <div className="flex gap-4 text-sm">
                  <span className="text-green-600 dark:text-green-400">✓ {dia.asistencias} {t('rrhh.reports.attendanceStatus.present')}</span>
                  <span className="text-red-600 dark:text-red-400">✗ {dia.ausencias} {t('rrhh.reports.attendanceStatus.absent')}</span>
                  <span className="text-orange-600 dark:text-orange-400">⚠ {dia.tardanzas} {t('rrhh.reports.attendanceStatus.late')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Resumen de solicitudes */}
      <Card title={t('rrhh.reports.requestsSummary')}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {solicitudesStats.length === 0 ? (
            <p className="col-span-full text-center text-slate-500 py-4">{t('rrhh.reports.noRequestData')}</p>
          ) : (
            solicitudesStats.map((tipo, index) => (
              <div key={index} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                <h4 className="font-semibold text-slate-900 dark:text-white mb-3">{tipo.tipo}</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">{t('rrhh.reports.requestStatus.total')}:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{tipo.cantidad}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600 dark:text-green-400">{t('rrhh.reports.requestStatus.approved')}:</span>
                    <span className="font-semibold">{tipo.aprobadas}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-orange-600 dark:text-orange-400">{t('rrhh.reports.requestStatus.pending')}:</span>
                    <span className="font-semibold">{tipo.pendientes}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Gráfico placeholder */}
      <Card title={t('rrhh.reports.trends')}>
        <div className="h-64 flex items-center justify-center text-slate-400">
          <BarChart2 size={48} className="mr-4" />
          <p>{t('rrhh.reports.trendsPlaceholder')}</p>
        </div>
      </Card>
    </div>
  );
};

export default ReportesPage;
