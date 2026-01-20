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
  const { t } = useTranslation();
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
                { name: 'A tiempo', value: latestPunctuality.valor, color: '#10b981' },
                { name: 'Tardanzas', value: Math.max(0, 100 - latestPunctuality.valor), color: '#f59e0b' },
            ]);
        }
    } catch (error) {
        console.error("Error loading KPIs:", error);
    } finally {
        setLoading(false);
    }
  };

  // Render seguro de gráficas vacías
  const renderEmptyState = () => (
    <div className="h-[300px] flex flex-col items-center justify-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
        <AlertCircle className="h-8 w-8 mb-2 opacity-50" />
        <p>{t('employeeDashboard.performance.empty')}</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl p-6 space-y-8 animate-fade-in">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-6">
        <div>
           <button onClick={() => navigate('/empleado/dashboard')} className="text-xs font-bold text-slate-400 hover:text-slate-600 mb-2 flex items-center gap-1 transition-colors">
              <ArrowLeft size={12} /> {t('employeeDashboard.performance.backDashboard')}
           </button>
           <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp className="text-red-600" />
            {t('employeeDashboard.performance.title')}
           </h1>
           <p className="text-slate-500 mt-1">{t('employeeDashboard.performance.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg shadow-sm">
            <Calendar size={16} className="text-slate-400" />
            <span className="text-sm font-bold text-slate-700">Enero 2026</span>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-slate-400 h-10 w-10"/></div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
            
            {/* Gráfica 1: Asistencia */}
            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
                    {t('employeeDashboard.performance.kpis.attendance.title')}
                </h3>
                
                {!attendanceData || attendanceData.length === 0 ? renderEmptyState() : (
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={attendanceData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                                <Tooltip 
                                    cursor={{fill: '#f8fafc'}}
                                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                                />
                                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Gráfica 2: Puntualidad */}
            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
                    {t('employeeDashboard.performance.kpis.punctuality.title')}
                </h3>

                {!punctualityData || punctualityData.length === 0 ? renderEmptyState() : (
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
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                )}
                
                {/* Leyenda manual */}
                <div className="flex justify-center gap-6 mt-4">
                    {punctualityData.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-sm text-slate-600">
                            <div className="w-3 h-3 rounded-full" style={{backgroundColor: item.color}} />
                            <span>{item.name} ({item.value}%)</span>
                        </div>
                    ))}
                </div>
            </div>

        </div>
      )}
    </div>
  );
}