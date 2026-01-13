import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { servicioKPIs } from '../../services/serviciosExtendidos';
import { KPI } from '../../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { toast } from 'react-toastify';

const POAProgressPage: React.FC = () => {
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [usandoFallback, setUsandoFallback] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      try {
        // intentar obtener KPIs del equipo como proxy de avance POA
        const datos = await servicioKPIs.listarKPIsEmpleado();
        setKpis(datos || []);
      } catch (e) {
        console.warn('No se pudieron cargar KPIs POA, usando datos simulados', e);
        setUsandoFallback(true);
        // fallback simulado
        setKpis([
          { id: '1', title: 'Avance global', current: 65, target: 100, unit: '%', status: 'Yellow' },
          { id: '2', title: 'Tareas críticas', current: 4, target: 10, unit: 'items', status: 'Red' },
          { id: '3', title: 'Atrasos', current: 12, target: 0, unit: 'days', status: 'Red' },
        ] as any);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const exportCSV = () => {
    const rows = [['KPI', 'Current', 'Target', 'Unit']];
    kpis.forEach((k) => rows.push([k.title, String(k.current), String(k.target), k.unit]));
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'poa_progress.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Exportado POA');
  };

  if (loading) return <div className="p-6">Cargando POA...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Avance POA del Equipo</h2>
          <p className="text-slate-500">% de avance, tareas críticas y atrasos</p>
        </div>
        <div className="flex items-center gap-2">
          {usandoFallback && <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded">Datos simulados</span>}
          <Button onClick={exportCSV}>Exportar</Button>
        </div>
      </div>

      <Card>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={kpis.map(k => ({ name: k.title, value: Number(k.current) }))}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#60a5fa" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <h3 className="font-medium mb-2">Tareas críticas</h3>
        <ul className="space-y-2 text-sm text-slate-600">
          <li>Proyecto Alpha — 3 tareas críticas</li>
          <li>Integración Beta — 1 tarea crítica</li>
        </ul>
      </Card>
    </div>
  );
};

export default POAProgressPage;
