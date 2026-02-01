import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight, Users, Building2, AlertCircle, Filter, TrendingUp, Activity, CheckCircle, Server, ShieldAlert } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { serviciosAPI } from '../../services/serviciosAPI';
import ActiveBanners from '../../components/layout/ActiveBanners';
import { useTranslation } from 'react-i18next';

interface PropiedadesTarjetaEstadistica {
  titulo: string;
  valor: string;
  tendencia?: string;
  tendenciaArriba?: boolean;
  Icono: React.ElementType;
  claseColor: string;
}

const TarjetaEstadistica: React.FC<PropiedadesTarjetaEstadistica> = ({
  titulo,
  valor,
  tendencia,
  tendenciaArriba,
  Icono,
  claseColor,
}) => {
  const { t } = useTranslation();
  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1">{titulo}</p>
          <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{valor}</h3>
        </div>
        <div className={`p-3 rounded-lg ${claseColor} bg-opacity-10`}>
          <Icono size={24} className={claseColor.replace('bg-', 'text-')} />
        </div>
      </div>
      {tendencia && (
        <div className="mt-4 flex items-center gap-1 text-xs font-medium">
          {tendenciaArriba ? (
            <ArrowUpRight size={14} className="text-green-500" />
          ) : (
            <ArrowDownRight size={14} className="text-red-500" />
          )}
          <span className={tendenciaArriba ? 'text-green-500' : 'text-red-500'}>{tendencia}</span>
          <span className="text-slate-400">{t('superAdminDashboard.stats.vsPrevMonth')}</span>
        </div>
      )}
    </div>
  );
};

const DashboardSuperAdmin: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [rangoTiempo, establecerRangoTiempo] = useState('Esta Semana');
  const [estadisticas, establecerEstadisticas] = useState<any>(null);
  const [cargando, establecerCargando] = useState(true);

  useEffect(() => {
    cargarEstadisticas();
  }, [rangoTiempo]);

  const cargarEstadisticas = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.dashboard.obtenerEstadisticas({ rango: rangoTiempo });
      establecerEstadisticas(datos);
    } catch (error) {
      console.error('Error al cargar estadísticas:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const renderizarEstadoServicios = () => {
    const servicios = estadisticas?.serviciosStatus || [];

    return (
      <Card className="mb-6 shadow-md border-slate-200">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-600">
              <Server size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">{t('superAdminDashboard.servicesStatus')}</h3>
              <p className="text-xs text-slate-500">{t('superAdminDashboard.servicesMonitor')}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 w-full md:w-auto">
            {servicios.map((s: any) => (
              <div key={s.id} className="flex-1 md:flex-initial flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                <div className={`p-1.5 rounded-full ${s.estado === 'ACTIVO' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                  {s.estado === 'ACTIVO' ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{s.nombre}</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold ${s.estado === 'ACTIVO' ? 'text-green-600' : 'text-red-600'}`}>
                      {s.estado}
                    </span>
                    <span className="text-[10px] text-slate-400 italic">{s.latencia}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/configuracion/api-keys')}
            className="w-full md:w-auto text-xs"
          >
            {t('superAdminDashboard.manageApiKeys')}
          </Button>
        </div>
      </Card>
    );
  };

  const renderizarLicenciasCriticas = () => {
    const licencias = estadisticas?.licenciasCriticas || [];

    return (
      <Card title={t('superAdminDashboard.criticalLicenses')} icon={ShieldAlert} className="h-full">
        {licencias.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500 border-b dark:border-slate-800">
                  <th className="text-left py-2 font-medium">{t('superAdminDashboard.table.company')}</th>
                  <th className="text-center py-2 font-medium">{t('superAdminDashboard.table.usage')}</th>
                  <th className="text-right py-2 font-medium">{t('superAdminDashboard.table.users')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {licencias.map((l: any) => (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-2.5 font-medium text-slate-900 dark:text-white truncate max-w-[120px]" title={l.nombre}>
                      {l.nombre}
                    </td>
                    <td className="py-2.5 text-center">
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-[10px] font-bold">
                        {l.uso}%
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {l.usuarios} / {l.limite}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle size={32} className="text-green-500 mb-2 opacity-20" />
            <p className="text-slate-400 text-sm">{t('superAdminDashboard.allLicensesOk')}</p>
          </div>
        )}
      </Card>
    );
  };

  const esDataInsuficiente = (data: any[]) => {
    return !data || data.length <= 1;
  };

  if (cargando) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
            <p className="text-slate-500 dark:text-slate-400">{t('superAdminDashboard.loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="mb-4 md:mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">{t('superAdminDashboard.title')}</h2>
        <p className="text-sm md:text-base text-slate-500 dark:text-slate-400">{t('superAdminDashboard.subtitle')}</p>
      </div>

      <ActiveBanners />

      {/* Estado de Servicios Externos */}
      {renderizarEstadoServicios()}

      {/* Controles */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <h3 className="font-semibold text-slate-900 dark:text-white">{t('superAdminDashboard.operationalSummary')}</h3>
        <div className="flex gap-2 w-full md:w-auto justify-start md:justify-end">
          <select
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={rangoTiempo}
            onChange={(e) => establecerRangoTiempo(e.target.value)}
          >
            <option value="Esta Semana">{t('superAdminDashboard.timeRange.week')}</option>
            <option value="Hoy">{t('superAdminDashboard.timeRange.today')}</option>
            <option value="Este Mes">{t('superAdminDashboard.timeRange.month')}</option>
            <option value="Este Trimestre">{t('superAdminDashboard.timeRange.quarter')}</option>
          </select>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={cargarEstadisticas}
          >
            <Filter size={16} /> {t('superAdminDashboard.refresh')}
          </Button>
        </div>
      </div>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <TarjetaEstadistica
          titulo={t('superAdminDashboard.stats.totalCompanies')}
          valor={estadisticas?.totalEmpresas?.toString() || '0'}
          tendencia={estadisticas?.tendenciaEmpresas ? `${estadisticas.tendenciaEmpresas > 0 ? '+' : ''}${estadisticas.tendenciaEmpresas}%` : undefined}
          tendenciaArriba={estadisticas?.tendenciaEmpresas > 0}
          Icono={Building2}
          claseColor="bg-red-500 text-red-600"
        />
        <TarjetaEstadistica
          titulo={t('superAdminDashboard.stats.totalEmployees')}
          valor={estadisticas?.totalEmpleados?.toLocaleString() || '0'}
          tendencia={estadisticas?.usuariosNuevos ? `+${estadisticas.usuariosNuevos} ${t('superAdminDashboard.stats.new')}` : undefined}
          tendenciaArriba={true}
          Icono={Users}
          claseColor="bg-slate-500 text-slate-600"
        />
        <TarjetaEstadistica
          titulo={t('superAdminDashboard.stats.activeCompanies')}
          valor={estadisticas?.empresasActivas?.toString() || '0'}
          tendencia={
            estadisticas
              ? `${estadisticas.empresasSuspendidas || 0} ${t('superAdminDashboard.stats.suspended')}`
              : undefined
          }
          tendenciaArriba={false}
          Icono={TrendingUp}
          claseColor="bg-red-500 text-red-600"
        />
        <TarjetaEstadistica
          titulo={t('superAdminDashboard.stats.activeSessions')}
          valor={estadisticas?.sesionesActivas?.toString() || '0'}
          tendencia={estadisticas?.empresasNuevas ? `+${estadisticas.empresasNuevas} ${t('superAdminDashboard.stats.new30d')}` : undefined}
          tendenciaArriba={true}
          Icono={Activity}
          claseColor="bg-slate-500 text-slate-600"
        />
      </div>

      {/* Fila 2: Gráfica principal + Licencias Críticas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Curva de crecimiento de empresas */}
        <div className="lg:col-span-2">
          <Card title={t('superAdminDashboard.charts.growth')}>
            <div className="h-72 w-full">
              {esDataInsuficiente(estadisticas?.crecimientoMensual) ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 bg-slate-50 dark:bg-slate-800/20 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                  <TrendingUp size={32} className="mb-2 opacity-20" />
                  <p className="text-sm font-medium">{t('superAdminDashboard.charts.insufficientData')}</p>
                  <p className="text-xs opacity-60">{t('superAdminDashboard.charts.insufficientDataHint')}</p>
                </div>
              ) : (
                <ResponsiveContainer width="99%" height="100%" debounce={50}>
                  <AreaChart data={estadisticas.crecimientoMensual} margin={{ left: -20, right: 0, top: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorEmpresas" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#b91c1c" stopOpacity={0.9} />
                        <stop offset="95%" stopColor="#fecaca" stopOpacity={0.1} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="altasEmpresas"
                      name={t('superAdminDashboard.charts.newCompanies')}
                      stroke="#b91c1c"
                      strokeWidth={3}
                      fill="url(#colorEmpresas)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>

        {/* Widget: Licencias Críticas */}
        <div>
          {renderizarLicenciasCriticas()}
        </div>
      </div>

      {/* Fila 3: Adquisición vs Cancelación y Donut de estados */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card title={t('superAdminDashboard.charts.acquisition')}>
          <div className="h-72 w-full">
            {esDataInsuficiente(estadisticas?.crecimientoMensual) ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <p className="text-sm">{t('superAdminDashboard.charts.insufficientHistory')}</p>
              </div>
            ) : (
              <ResponsiveContainer width="99%" height="100%" debounce={50}>
                <BarChart data={estadisticas.crecimientoMensual}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                  <Tooltip />
                  <Bar
                    dataKey="altasEmpresas"
                    stackId="empresas"
                    fill="#b91c1c"
                    radius={[4, 4, 0, 0]}
                    name={t('superAdminDashboard.charts.new')}
                    barSize={40}
                  />
                  <Bar
                    dataKey="bajasEmpresas"
                    stackId="empresas"
                    fill="#94a3b8"
                    radius={[0, 0, 0, 0]}
                    name={t('superAdminDashboard.charts.cancelled')}
                    barSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Donut: Estado de empresas */}
        <Card title={t('superAdminDashboard.charts.statusDist')}>
          <div className="h-72 w-full flex flex-col md:flex-row items-center justify-center gap-4">
            {estadisticas?.estadosEmpresas && estadisticas.estadosEmpresas.length > 0 ? (
              <>
                <div className="w-full md:w-1/2 h-60 relative">
                  <ResponsiveContainer width="99%" height="100%" debounce={50}>
                    <PieChart>
                      <Pie
                        data={estadisticas.estadosEmpresas}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="valor"
                      >
                        {estadisticas.estadosEmpresas.map((entrada: any, indice: number) => (
                          <Cell key={`estado-cell-${indice}`} fill={entrada.nombre === 'Activas' ? '#b91c1c' : '#94a3b8'} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center hidden md:block">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">{estadisticas.totalEmpresas}</span>
                    <p className="text-[10px] text-slate-500 uppercase font-bold">{t('superAdminDashboard.charts.total')}</p>
                  </div>
                </div>
                <div className="w-full md:w-1/2 space-y-3">
                  {estadisticas.estadosEmpresas.map((entrada: any) => {
                    const total = estadisticas.totalEmpresas || 1;
                    const porcentaje = ((entrada.valor as number) / total) * 100;
                    const isActivo = entrada.nombre === 'Activas';
                    return (
                      <div key={entrada.nombre} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block w-3 h-3 rounded-full"
                            style={{ backgroundColor: isActivo ? '#b91c1c' : '#94a3b8' }}
                          />
                          <span className="text-slate-700 dark:text-slate-200">{entrada.nombre}</span>
                        </div>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {entrada.valor} ({porcentaje.toFixed(0)}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-slate-400">{t('superAdminDashboard.charts.noStatusData')}</p>
            )}
          </div>
        </Card>
      </div>

      {/* Fila 4: Distribución geográfica y Auditoría */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card title={t('superAdminDashboard.charts.geoPresence')}>
          <div className="space-y-4">
            {estadisticas?.empresasPorPais && estadisticas.empresasPorPais.length > 0 ? (
              estadisticas.empresasPorPais.map((item: any) => (
                <div key={item.pais} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-900 dark:text-white">{item.pais}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {item.total} <span className="text-xs font-normal text-slate-400">({(item.porcentaje || 0).toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-red-600 h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(item.porcentaje || 0, 100)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">{t('superAdminDashboard.charts.noGeoData')}</p>
            )}
          </div>
        </Card>

        <Card title={t('superAdminDashboard.audit.title')}>
          <div className="space-y-4">
            {estadisticas?.auditoriaReciente && estadisticas.auditoriaReciente.length > 0 ? (
              estadisticas.auditoriaReciente.slice(0, 5).map((item: any, index: number) => (
                <div key={index} className="flex items-start gap-3 text-sm pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                  <div className="mt-1 p-1 bg-slate-100 dark:bg-slate-800 rounded">
                    <Activity size={12} className="text-slate-500" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-900 dark:text-white">{item.accion}</span>
                    <span className="text-xs text-slate-500">
                      {item.entidad} • {item.fecha ? new Date(item.fecha).toLocaleTimeString() : ''}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">{t('superAdminDashboard.audit.empty')}</p>
            )}
            <Button variant="ghost" size="sm" onClick={() => navigate('/superadmin/auditoria')} className="w-full text-xs text-slate-500">
              {t('superAdminDashboard.audit.viewAll')}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardSuperAdmin;
