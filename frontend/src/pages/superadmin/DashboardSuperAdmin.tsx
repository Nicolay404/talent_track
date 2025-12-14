import React, { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Users, Building2, AlertCircle, Sparkles, Filter, TrendingUp } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { serviciosAPI } from '../../services/serviciosAPI';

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
  const [rangoTiempo, establecerRangoTiempo] = useState('Esta Semana');
  const [estadisticas, establecerEstadisticas] = useState<any>(null);
  const [cargando, establecerCargando] = useState(true);

  useEffect(() => {
    cargarEstadisticas();
  }, []);

  const cargarEstadisticas = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.dashboard.obtenerEstadisticas();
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
            <Button size="sm" className="mt-4 bg-white text-indigo-600 hover:bg-indigo-50 border-none">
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
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Panel de Control - SuperAdmin</h2>
        <p className="text-slate-500 dark:text-slate-400">Vista general del sistema TalentTrack</p>
      </div>

      {/* Insights de IA */}
      {renderizarInsightsIA()}

      {/* Controles */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-900 dark:text-white">Resumen General</h3>
        <div className="flex gap-2">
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
          <Button variant="outline" size="sm" className="gap-2">
            <Filter size={16} /> Filtrar
          </Button>
        </div>
      </div>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
          tendencia={`${estadisticas?.empresasInactivas || 0} inactivas`}
          tendenciaArriba={false}
          Icono={TrendingUp}
          claseColor="bg-brand-500 text-brand-600"
        />
        <TarjetaEstadistica
          titulo="Empresas Nuevas"
          valor={estadisticas?.empresasNuevas?.toString() || '0'}
          tendencia="Últimos 30 días"
          tendenciaArriba={true}
          Icono={AlertCircle}
          claseColor="bg-orange-500 text-orange-600"
        />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribución de Empresas por Tamaño */}
        <Card title="Distribución por Tamaño de Empresa">
          <div className="h-72 w-full flex items-center justify-center">
            {estadisticas?.empresasPorTamano && estadisticas.empresasPorTamano.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={estadisticas.empresasPorTamano}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(props: any) => `${props.nombre}: ${props.valor}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="valor"
                  >
                    {estadisticas.empresasPorTamano.map((entrada: any, indice: number) => (
                      <Cell key={`cell-${indice}`} fill={entrada.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-400">
                <p>No hay datos disponibles</p>
              </div>
            )}
          </div>
        </Card>

        {/* Información de Roles */}
        <Card title="Distribución de Roles de Usuario">
          <div className="h-72 w-full">
            {estadisticas?.distribucionRoles ? (
              <div className="space-y-4 pt-4">
                {Object.entries(estadisticas.distribucionRoles).map(([rol, cantidad]: [string, any]) => (
                  <div key={rol} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 capitalize">
                      {rol.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div 
                          className="bg-brand-500 h-2 rounded-full transition-all"
                          style={{ width: `${Math.min((cantidad / (estadisticas.totalEmpleados || 1)) * 100, 100)}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-slate-900 dark:text-white w-8 text-right">
                        {cantidad}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">
                <p>No hay datos de roles disponibles</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Crecimiento Mensual */}
      <Card title="Crecimiento del Sistema (Últimos 4 Meses)">
        <div className="h-80 w-full">
          {estadisticas?.crecimientoMensual && estadisticas.crecimientoMensual.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={estadisticas.crecimientoMensual}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                <Tooltip />
                <Bar dataKey="empresas" fill="#d51f36" radius={[8, 8, 0, 0]} name="Empresas" />
                <Bar dataKey="empleados" fill="#e94b5f" radius={[8, 8, 0, 0]} name="Empleados" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              <p>No hay datos de crecimiento disponibles</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default DashboardSuperAdmin;
