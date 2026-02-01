import React, { useState, useEffect, useCallback } from 'react';
import { FileText, AlertTriangle, Shield, Activity, Eye, CheckCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { serviciosAPI } from '../../services/serviciosAPI';
import ActiveBanners from '../../components/layout/ActiveBanners';
import { useTranslation } from 'react-i18next';

const DashboardAuditor: React.FC = () => {
  const { t } = useTranslation();
  const { usuario } = useAuth();
  const [estadisticas, setEstadisticas] = useState<{
    total_logs: number | string;
    logs_recientes: number | string;
    alertas_criticas: number | string;
    usuarios_activos: number | string;
    total_usuarios: number | string;
    actividad_por_modulo: any[];
    eventos_recientes: any[];
    alertas_reales: any[];
  }>({
    total_logs: 0,
    logs_recientes: 0,
    alertas_criticas: 3,
    usuarios_activos: 0,
    total_usuarios: 0,
    actividad_por_modulo: [],
    eventos_recientes: [],
    alertas_reales: [],
  });
  const [cargando, setCargando] = useState(true);

  const cargarDatos = useCallback(async () => {
    try {
      const resumen = await serviciosAPI.auditoria.obtenerResumen().catch(err => {
        if (err.response?.status === 403) return { error: '403' };
        throw err;
      });

      const resumenHoy = await serviciosAPI.auditoria.obtenerResumen({ dias: 1 }).catch(err => {
        if (err.response?.status === 403) return { error: '403' };
        return { total_registros: 0 };
      });

      if (resumen.error === '403') {
        setEstadisticas({
          total_logs: 'Sin permiso',
          logs_recientes: 'Sin permiso',
          alertas_criticas: 'N/A',
          usuarios_activos: 'N/A',
          total_usuarios: 'N/A',
          actividad_por_modulo: [],
          eventos_recientes: [],
          alertas_reales: [],
        });
      } else {
        setEstadisticas({
          total_logs: resumen.total_registros,
          logs_recientes: resumenHoy.total_registros || 0,
          alertas_criticas: resumen.alertas_criticas_data?.length || 0,
          usuarios_activos: resumen.usuarios_activos,
          total_usuarios: resumen.total_usuarios_sistema || 'N/A',
          actividad_por_modulo: resumen.actividad_por_modulo || [],
          eventos_recientes: resumen.eventos_recientes || [],
          alertas_reales: resumen.alertas_criticas_data || [],
        });
      }
    } catch (error) {
      // Usar un log silencioso o reportar a un servicio de monitoreo en prod
      setEstadisticas(prev => ({
        ...prev,
        total_logs: 'Error',
        usuarios_activos: 'Error',
      }));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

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
      titulo: t('auditorDashboard.stats.totalLogs'),
      valor: estadisticas.total_logs,
      icono: FileText,
      color: 'from-blue-500 to-blue-600',
      descripcion: t('auditorDashboard.stats.totalRecords'),
    },
    {
      titulo: t('auditorDashboard.stats.recentActivity'),
      valor: estadisticas.logs_recientes,
      icono: Activity,
      color: 'from-green-500 to-green-600',
      descripcion: t('auditorDashboard.stats.last24h'),
    },
    {
      titulo: t('auditorDashboard.stats.activeUsers'),
      valor: estadisticas.usuarios_activos,
      icono: Shield,
      color: 'from-purple-500 to-purple-600',
      descripcion: t('auditorDashboard.stats.inSystem'),
    },
    {
      titulo: t('auditorDashboard.stats.totalUsers'),
      valor: estadisticas.total_usuarios,
      icono: Shield,
      color: 'from-slate-500 to-slate-600',
      descripcion: t('auditorDashboard.stats.registered'),
    },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('auditorDashboard.title')}</h2>
        <p className="text-slate-500 dark:text-slate-400">
          {t('auditorDashboard.subtitle', { user: usuario?.username })}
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

      <div className="grid grid-cols-1 gap-6">
        {/* Actividad por Módulo */}
        <Card title={t('auditorDashboard.moduleActivity.title')}>
          <div className="space-y-4">
            {estadisticas.actividad_por_modulo.length > 0 ? (
              estadisticas.actividad_por_modulo.map((item, index) => {
                const colors = [
                  'from-blue-500 to-blue-600',
                  'from-green-500 to-green-600',
                  'from-purple-500 to-purple-600',
                  'from-orange-500 to-orange-600',
                  'from-pink-500 to-pink-600'
                ];
                const color = colors[index % colors.length];
                return (
                  <div key={index}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-slate-600 dark:text-slate-400">{item.modulo}</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{item.actividad} {t('auditorDashboard.moduleActivity.actions')}</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div
                        className={`bg-gradient-to-r ${color} h-2 rounded-full transition-all duration-300`}
                        style={{ width: `${Math.min((item.actividad / Number(estadisticas.total_logs || 1)) * 100, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center text-slate-500 py-4">{t('auditorDashboard.moduleActivity.empty')}</p>
            )}
          </div>
        </Card>
      </div>

      {/* Eventos Recientes */}
      <Card title={t('auditorDashboard.recentEvents.title')}>
        <div className="space-y-3">
          {estadisticas.eventos_recientes.length > 0 ? (
            estadisticas.eventos_recientes.map((evento, index) => {
              const icons = [CheckCircle, Eye, Shield, AlertTriangle];
              const colors = ['text-green-500', 'text-blue-500', 'text-purple-500', 'text-red-500'];
              const Icono = icons[index % icons.length];
              const color = colors[index % colors.length];

              return (
                <div key={index} className="flex items-start p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                  <div className={`p-2 rounded-lg ${color} bg-opacity-10 mr-4`}>
                    <Icono size={20} className={color} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{evento.accion}</p>
                      <span className="text-xs text-slate-400">{evento.tiempo}</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{evento.usuario}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 truncate">{evento.detalle}</p>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-center text-slate-500 py-4">{t('auditorDashboard.recentEvents.empty')}</p>
          )}
        </div>
      </Card>


      {/* Estado del Sistema */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card title={t('auditorDashboard.status.security')}>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <Shield size={32} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400 mb-1">{t('auditorDashboard.status.optimal')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('auditorDashboard.status.noIncidents')}</p>
          </div>
        </Card>

        <Card title={t('auditorDashboard.status.performance')}>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <Activity size={32} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mb-1">{t('auditorDashboard.status.normal')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('auditorDashboard.status.optimalResponse')}</p>
          </div>
        </Card>

        <Card title={t('auditorDashboard.status.uptime')}>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
              <CheckCircle size={32} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mb-1">99.9%</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('auditorDashboard.status.last30d')}</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardAuditor;
