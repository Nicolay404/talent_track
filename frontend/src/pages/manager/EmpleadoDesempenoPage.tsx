import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { servicioDashboard } from '../../services/serviciosAPI';
import { servicioKPIs } from '../../services/serviciosExtendidos';
import { KPI } from '../../types';
import { Button } from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { toast } from 'react-toastify';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

const EmpleadoDesempenoPage: React.FC = () => {
  const { id } = useParams();
  const usuarioId = id || undefined;
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [selectedKPI, setSelectedKPI] = useState<KPI | null>(null);
  const [kpiHistory, setKpiHistory] = useState<Array<{ date: string; value: number }>>([]);
  const [cargando, setCargando] = useState(true);
  const [usandoFallback, setUsandoFallback] = useState(false);
  const [umbral, setUmbral] = useState<number>(0.8); // 80%

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      try {
        const datos = await servicioDashboard.obtenerKPIs(usuarioId);
        const lista = datos || [];
        setKpis(lista);
        if (lista.length > 0) setSelectedKPI(lista[0]);
      } catch (err) {
        console.error('Error al cargar KPIs del empleado:', err);
        toast.error('No se pudieron obtener los KPIs');
          setUsandoFallback(true);
        setUsandoFallback(true);
      } finally {
        setCargando(false);
      }
    };
    if (usuarioId) cargar();
  }, [usuarioId]);

  const exportCSV = () => {
    const rows = [['KPI', 'Current', 'Target', 'Unit']];
    kpis.forEach((k) => rows.push([k.title, String(k.current), String(k.target), k.unit]));
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kpis_usuario_${usuarioId || 'unknown'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const alerts = kpis.filter((k) => k.current < k.target * umbral);

  useEffect(() => {
    const cargarHistorial = async () => {
      if (!selectedKPI) return;
      try {
        // intentar obtener historial real
        const historial = await servicioKPIs.obtenerHistorialKPI(selectedKPI.id);
        if (historial && historial.length > 0) {
          setKpiHistory(historial.map((h: any) => ({ date: h.date || h.timestamp || h.x, value: Number(h.value || h.y || h.valor || 0) })));
        } else {
          // simular serie: generar 12 puntos mensuales alrededor del valor actual
          const puntos = Array.from({ length: 12 }).map((_, i) => {
            const d = new Date();
            d.setMonth(d.getMonth() - (11 - i));
            const jitter = (Math.random() - 0.5) * (selectedKPI.current * 0.1);
            return { date: d.toISOString(), value: Math.max(0, selectedKPI.current + jitter) };
          });
          setKpiHistory(puntos);
        }
      } catch (e) {
        console.error('Error al cargar historial KPI, usando datos simulados', e);
        setUsandoFallback(true);
      }
    };
    cargarHistorial();
  }, [selectedKPI]);

  if (cargando) return <div className="p-6">Cargando KPIs...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Historial de Desempeño</h2>
          <p className="text-slate-500">Usuario: {usuarioId}</p>
        </div>
        <div className="flex items-center gap-2">
          {usandoFallback && <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded">Datos simulados</span>}
            <select value={selectedKPI?.id || ''} onChange={(e) => setSelectedKPI(kpis.find(k => k.id === e.target.value) || null)} className="px-2 py-1 border rounded">
              {kpis.map(k => <option key={k.id} value={k.id}>{k.title}</option>)}
            </select>
            <input
              type="number"
              step="0.05"
              min={0.1}
              max={1}
              value={umbral}
              onChange={(e) => setUmbral(Number(e.target.value))}
              className="w-24 px-2 py-1 border rounded"
            />
          <Button onClick={exportCSV}>Exportar KPIs</Button>
        </div>
      </div>

      {alerts.length > 0 && (
        <Card>
          <p className="font-medium mb-2">Alertas</p>
          <ul className="text-sm text-slate-600 space-y-1">
            {alerts.map((a) => (
              <li key={a.id}>{a.title}: {a.current} / {a.target} {a.unit}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h3 className="text-lg font-medium mb-4">KPIs actuales</h3>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={kpis.map(k => ({ name: k.title, current: k.current, target: k.target }))}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="current" fill="#4ade80" />
              <Bar dataKey="target" fill="#60a5fa" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {selectedKPI && (
        <Card>
          <h3 className="text-lg font-medium mb-4">Tendencia: {selectedKPI.title}</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <LineChart data={kpiHistory.map(h => ({ date: new Date(h.date).toLocaleDateString(), value: Number(h.value.toFixed(2)) }))}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#60a5fa" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
};

export default EmpleadoDesempenoPage;
