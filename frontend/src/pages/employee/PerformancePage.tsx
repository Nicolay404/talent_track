import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    Cell, PieChart, Pie
} from "recharts";
import {
    TrendingUp, Calendar, AlertCircle, Loader2, ArrowLeft
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import kpiService from "../../services/employee/kpi.service";

export default function PerformancePage() {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    // Estados para datos
    const [attendanceData, setAttendanceData] = useState<any[]>([]);
    const [punctualityData, setPunctualityData] = useState<any[]>([]);

    useEffect(() => {
        loadKPIs();
    }, []);

    const loadKPIs = async () => {
        setLoading(true);
        try {
            const data = await kpiService.getMyKPIs();

            // Mapear datos para las gráficas
            // Filtramos por nombres deKPIs (ej: Asistencia, Puntualidad)
            const attendance = data
                .filter(k => k.definicion.nombre.toLowerCase().includes('asistencia'))
                .map(k => ({ name: k.periodo, value: k.valor }));

            const latestPunctuality = data
                .filter(k => k.definicion.nombre.toLowerCase().includes('puntualidad'))
                .pop();

            setAttendanceData(attendance.length > 0 ? attendance : []);

            if (latestPunctuality) {
                setPunctualityData([
                    { name: t('employeePerformance.kpis.punctuality.onTime'), value: latestPunctuality.valor, color: '#10b981' },
                    { name: t('employeePerformance.kpis.punctuality.late'), value: Math.max(0, 100 - latestPunctuality.valor), color: '#f59e0b' },
                ]);
            }
        } catch (error) {
            console.error("Error loading KPIs:", error);
        } finally {
            setLoading(false);
        }
    };

    // Render seguro de gráficas vacías
    const renderEmptyState = (title: string, icon: React.ReactNode) => (
        <div className="h-[300px] flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 bg-slate-50/50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 transition-all hover:bg-slate-50 dark:hover:bg-slate-900">
            <div className="p-4 bg-white dark:bg-slate-800 rounded-full shadow-sm mb-4">
                {icon}
            </div>
            <p className="font-semibold text-slate-600 dark:text-slate-400">{title}</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{t('employeePerformance.empty')}</p>
        </div>
    );

    const currentMonthYear = new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(new Date());

    return (
        <div className="mx-auto max-w-6xl p-6 space-y-8 animate-fade-in bg-slate-50 dark:bg-slate-950 min-h-screen">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
                <div>
                    <button onClick={() => navigate('/empleado/dashboard')} className="text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 mb-2 flex items-center gap-1 transition-colors">
                        <ArrowLeft size={12} /> {t('employeePerformance.back')}
                    </button>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3">
                        <div className="p-2 bg-red-500/10 rounded-lg">
                            <TrendingUp className="text-red-600 dark:text-red-400" />
                        </div>
                        {t('employeePerformance.title')}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">{t('employeePerformance.subtitle')}</p>
                </div>

                <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-2 rounded-lg shadow-sm">
                    <Calendar size={16} className="text-slate-400 dark:text-slate-500" />
                    <span className="text-sm font-bold text-slate-700 dark:text-slate-200 capitalize">{currentMonthYear}</span>
                </div>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <Loader2 className="animate-spin text-blue-500 h-10 w-10" />
                    <p className="text-slate-400 dark:text-slate-500 font-medium anim-pulse">{t('employeePerformance.loading')}</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 gap-8">

                    {/* Gráfica 1: Asistencia */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
                        <h3 className="font-bold text-slate-700 dark:text-slate-200 mb-6 flex items-center gap-2">
                            <div className="w-2 h-6 bg-blue-500 rounded-full" />
                            {t('employeePerformance.kpis.attendance.title')}
                        </h3>

                        {!attendanceData || attendanceData.length === 0 ? renderEmptyState(t('employeePerformance.kpis.attendance.emptyTitle'), <Calendar size={24} className="text-blue-500" />) : (
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={attendanceData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
                                        <XAxis
                                            dataKey="name"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: 'currentColor', fontSize: 12 }}
                                            className="text-slate-500 dark:text-slate-400"
                                            dy={10}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: 'currentColor', fontSize: 12 }}
                                            className="text-slate-500 dark:text-slate-400"
                                        />
                                        <Tooltip
                                            cursor={{ fill: 'currentColor', opacity: 0.1 }}
                                            contentStyle={{
                                                borderRadius: '8px',
                                                border: 'none',
                                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                backgroundColor: 'var(--tooltip-bg, #fff)',
                                                color: 'var(--tooltip-color, #1e293b)'
                                            }}
                                            itemStyle={{ color: 'inherit' }}
                                        />
                                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    {/* Gráfica 2: Puntualidad */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
                        <h3 className="font-bold text-slate-700 dark:text-slate-200 mb-6 flex items-center gap-2">
                            <div className="w-2 h-6 bg-emerald-500 rounded-full" />
                            {t('employeePerformance.kpis.punctuality.title')}
                        </h3>

                        {!punctualityData || punctualityData.length === 0 ? renderEmptyState(t('employeePerformance.kpis.punctuality.emptyTitle'), <TrendingUp size={24} className="text-emerald-500" />) : (
                            <>
                                <div className="h-64 w-full flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={punctualityData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={100}
                                                paddingAngle={5}
                                                dataKey="value"
                                            >
                                                {punctualityData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    borderRadius: '8px',
                                                    border: 'none',
                                                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                                    backgroundColor: 'var(--tooltip-bg, #fff)',
                                                    color: 'var(--tooltip-color, #1e293b)'
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* Leyenda manual */}
                                <div className="flex justify-center gap-6 mt-4">
                                    {punctualityData.map((item, idx) => (
                                        <div key={idx} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                                            <span>{item.name} ({item.value}%)</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                </div>
            )}
        </div>
    );
}