import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight, Users, Building2, AlertCircle, Sparkles, Filter, TrendingUp } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { serviciosAPI } from '../../services/serviciosAPI';
import ActiveBanners from '../../components/layout/ActiveBanners';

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
}) => (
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
        <span className="text-slate-400">vs mes anterior</span>
      </div>
    )}
  </div>
);

const DashboardSuperAdmin: React.FC = () => {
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
      // Pasar el rango de tiempo como parámetro (aunque el backend todavía no lo procese totalmente, 
      // dejamos la estructura lista)
      const datos = await serviciosAPI.dashboard.obtenerEstadisticas({ rango: rangoTiempo });
      establecerEstadisticas(datos);
    } catch (error) {
      console.error('Error al cargar estadísticas:', error);
    } finally {
      establecerCargando(false);
    }
  };

  // Generar insights dinámicos basados en datos reales
  const generarInsights = () => {
    if (!estadisticas) return [];
    
    const insights = [];
    
    if (estadisticas.tendenciaEmpresas > 0) {
      insights.push(`El crecimiento de empresas ha aumentado un ${estadisticas.tendenciaEmpresas}% este mes.`);
    }
    
    if (estadisticas.usuariosNuevos > 0) {
      insights.push(`${estadisticas.usuariosNuevos} nuevos usuarios se han registrado en los últimos 30 días.`);
    }
    
    if (estadisticas.attendanceRate >= 90) {
      insights.push(`Tasa de adopción del sistema: ${estadisticas.attendanceRate}% - Excelente engagement.`);
    }
    
    return insights;
  };

  const renderizarInsightsIA = () => {
    const insights = generarInsights();
    
    return (
      <Card className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-none mb-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-white/20 rounded-lg">
            <Sparkles size={24} className="text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-lg mb-2">Insights de IA - Análisis del Sistema</h3>
            <ul className="space-y-2 text-sm text-indigo-50">
              {insights.length > 0 ? (
                insights.map((insight, index) => (
                  <li key={index} className="flex items-center gap-2">
                    • {insight}
                  </li>
                ))
              ) : (
                <li className="flex items-center gap-2">
                  • Cargando análisis del sistema...
                </li>
              )}
            </ul>
            <Button 
              size="sm" 
              onClick={() => navigate('/superadmin/auditoria')}
              className="mt-4 !bg-white !text-purple-700 hover:!bg-gray-100 border-none shadow-sm"
            >
              Ver Análisis Detallado
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  if (cargando) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
            <p className="text-slate-500 dark:text-slate-400">Cargando estadísticas...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="mb-4 md:mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">Panel de Control - SuperAdmin</h2>
        <p className="text-sm md:text-base text-slate-500 dark:text-slate-400">Vista general del sistema TalentTrack</p>
      </div>

      <ActiveBanners />

      {/* Insights de IA */}
      {renderizarInsightsIA()}

      {/* Controles */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <h3 className="font-semibold text-slate-900 dark:text-white">Resumen General</h3>
        <div className="flex gap-2 w-full md:w-auto justify-start md:justify-end">
          <select
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={rangoTiempo}
            onChange={(e) => establecerRangoTiempo(e.target.value)}
          >
            <option>Hoy</option>
            <option>Esta Semana</option>
            <option>Este Mes</option>
            <option>Este Trimestre</option>
          </select>
          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2"
            onClick={cargarEstadisticas}
          >
            <Filter size={16} /> Filtrar
          </Button>
        </div>
      </div>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <TarjetaEstadistica
          titulo="Total Empresas"
          valor={estadisticas?.totalEmpresas?.toString() || '0'}
          tendencia={estadisticas?.tendenciaEmpresas ? `${estadisticas.tendenciaEmpresas > 0 ? '+' : ''}${estadisticas.tendenciaEmpresas}%` : undefined}
          tendenciaArriba={estadisticas?.tendenciaEmpresas > 0}
          Icono={Building2}
          claseColor="bg-blue-500 text-blue-600"
        />
        <TarjetaEstadistica
          titulo="Total Empleados"
          valor={estadisticas?.totalEmpleados?.toLocaleString() || '0'}
          tendencia={estadisticas?.usuariosNuevos ? `+${estadisticas.usuariosNuevos} nuevos` : undefined}
          tendenciaArriba={true}
          Icono={Users}
          claseColor="bg-green-500 text-green-600"
        />
        <TarjetaEstadistica
          titulo="Empresas Activas"
          valor={estadisticas?.empresasActivas?.toString() || '0'}
          tendencia={
            estadisticas
              ? `${estadisticas.empresasSuspendidas || 0} suspendidas · ${estadisticas.empresasEliminadas || 0} baja`
              : undefined
          }
          tendenciaArriba={false}
          Icono={TrendingUp}
          claseColor="bg-brand-500 text-brand-600"
        />
        <TarjetaEstadistica
          titulo="Usuarios Concurrentes Ahora"
          valor={estadisticas?.sesionesActivas?.toString() || '0'}
          tendencia={estadisticas?.empresasNuevas ? `+${estadisticas.empresasNuevas} empresas nuevas (30d)` : undefined}
          tendenciaArriba={true}
          Icono={AlertCircle}
          claseColor="bg-orange-500 text-orange-600"
        />
      </div>

      {/* Fila 2: Gráfica principal + Donut de estados */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Curva de crecimiento de empresas */}
        <Card title="Crecimiento de Empresas (Últimos 4 meses)">
          <div className="h-72 w-full">
            {estadisticas?.crecimientoMensual && estadisticas.crecimientoMensual.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={estadisticas.crecimientoMensual} margin={{ left: -20, right: 0, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEmpresas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#b91c1c" stopOpacity={0.9} />
                      <stop offset="95%" stopColor="#fecaca" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="altasEmpresas"
                    name="Empresas nuevas"
                    stroke="#b91c1c"
                    strokeWidth={2}
                    fill="url(#colorEmpresas)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">
                <p>No hay datos de crecimiento disponibles</p>
              </div>
            )}
          </div>
        </Card>

        {/* Donut: Estado de empresas */}
        <Card title="Estado de Suscripciones / Empresas">
          <div className="h-72 w-full flex flex-col md:flex-row items-center justify-center gap-4">
            {estadisticas?.estadosEmpresas && estadisticas.estadosEmpresas.length > 0 ? (
              <>
                <div className="w-full md:w-1/2 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={estadisticas.estadosEmpresas}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={4}
                        dataKey="valor"
                      >
                        {estadisticas.estadosEmpresas.map((entrada: any, indice: number) => (
                          <Cell key={`estado-cell-${indice}`} fill={entrada.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: any, _name: any, props: any) => {
                          const total = estadisticas.totalEmpresas || 1;
                          const porcentaje = ((value as number) / total) * 100;
                          return [`${value} (${porcentaje.toFixed(1)}%)`, props.payload.nombre];
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full md:w-1/2 space-y-3">
                  {estadisticas.estadosEmpresas.map((entrada: any) => {
                    const total = estadisticas.totalEmpresas || 1;
                    const porcentaje = ((entrada.valor as number) / total) * 100;
                    return (
                      <div key={entrada.nombre} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block w-3 h-3 rounded-full"
                            style={{ backgroundColor: entrada.color }}
                          />
                          <span className="text-slate-700 dark:text-slate-200">{entrada.nombre}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {entrada.valor}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {porcentaje.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="text-center text-slate-400">
                <p>No hay datos de estados de empresas disponibles</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Fila 3: Adquisición vs Cancelación (churn) */}
      <Card title="Adquisición vs Cancelación (Últimos 4 meses)">
        <div className="h-64 md:h-80 w-full">
          {estadisticas?.crecimientoMensual && estadisticas.crecimientoMensual.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={estadisticas.crecimientoMensual}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                <Tooltip />
                <Bar
                  dataKey="altasEmpresas"
                  stackId="empresas"
                  fill="#16a34a"
                  radius={[8, 8, 0, 0]}
                  name="Nuevas empresas"
                />
                <Bar
                  dataKey="bajasEmpresas"
                  stackId="empresas"
                  fill="#ef4444"
                  radius={[0, 0, 0, 0]}
                  name="Empresas de baja"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              <p>No hay datos de adquisición/cancelación disponibles</p>
            </div>
          )}
        </div>
      </Card>

      {/* Fila 4: Distribución geográfica y top consumo de recursos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card title="Empresas por Región / País">
          <div className="space-y-3">
            {estadisticas?.empresasPorPais && estadisticas.empresasPorPais.length > 0 ? (
              estadisticas.empresasPorPais.map((item: any) => (
                <div key={item.pais} className="flex items-center justify-between text-sm">
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-900 dark:text-white">{item.pais}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {item.total} empresas
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-32 bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-brand-500 h-2 rounded-full"
                        style={{ width: `${Math.min(item.porcentaje || 0, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {(item.porcentaje || 0).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No hay datos geográficos disponibles todavía.</p>
            )}
          </div>
        </Card>

        <Card title="Top 5 Empresas con más Actividad">
          <div className="space-y-3 overflow-x-auto">
            {estadisticas?.topEmpresasActividad && estadisticas.topEmpresasActividad.length > 0 ? (
              <>
                <div className="min-w-[520px]">
                  <div className="grid grid-cols-3 text-xs font-medium text-slate-500 uppercase">
                    <span>Empresa</span>
                    <span className="text-right">Usuarios totales</span>
                    <span className="text-right">Peticiones (última hora)</span>
                  </div>
                  {estadisticas.topEmpresasActividad.map((item: any) => (
                    <div
                      key={item.empresaId}
                      className="grid grid-cols-3 items-center text-sm py-1 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                    >
                      <span className="truncate text-slate-900 dark:text-white" title={item.empresa}>
                        {item.empresa}
                      </span>
                      <span className="text-right text-slate-700 dark:text-slate-200">{item.usuariosTotales}</span>
                      <span className="text-right text-slate-700 dark:text-slate-200">{item.peticionesUltimaHora}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400">Aún no hay suficiente actividad registrada.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Fila 5: Auditoría reciente y alertas del sistema */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <Card title="Auditoría Reciente">
          <div className="space-y-3">
            {estadisticas?.auditoriaReciente && estadisticas.auditoriaReciente.length > 0 ? (
              estadisticas.auditoriaReciente.map((item: any, index: number) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-900 dark:text-white">{item.accion}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {item.entidad} • {item.fecha ? new Date(item.fecha).toLocaleString() : ''}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">Sin actividades recientes registradas.</p>
            )}
          </div>
        </Card>

        <Card title="Alertas del Sistema">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-slate-700 dark:text-slate-200">Alertas críticas abiertas</span>
              <span className="font-semibold text-red-600 dark:text-red-400">
                {estadisticas?.alertasCriticasAbiertas ?? 0}
              </span>
            </div>
            {/* Se puede enriquecer cuando el backend exponga detalle resumido de alertas */}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Revisa el módulo de Alertas para ver detalle por tipo, prioridad y estado.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DashboardSuperAdmin;
