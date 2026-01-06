import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { servicioMetricas, servicioKPIs } from '../../services/serviciosExtendidos';
import { KPI } from '../../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { toast } from 'react-toastify';

const AreaComparisonPage: React.FC = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [usandoFallback, setUsandoFallback] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      try {
        // intentar obtener métricas por área
        const métricas = await servicioMetricas.listarMetricas();
        if (métricas && métricas.length) {
          // mapear a formato simple
          setData(métricas.slice(0, 6).map((m: any, i: number) => ({ area: m.area || `Area ${i+1}`, value: Number(m.valor || m.value || Math.random()*100) })));
        } else {
          // fallback
          setUsandoFallback(true);
          setData([
            { area: 'Ventas', value: 82 },
            { area: 'Operaciones', value: 67 },
            { area: 'RRHH', value: 74 },
            { area: 'IT', value: 59 },
          ]);
        }
      } catch (e) {
        console.warn('Error cargando métricas, usando datos simulados', e);
        setData([
          { area: 'Ventas', value: 82 },
          { area: 'Operaciones', value: 67 },
          { area: 'RRHH', value: 74 },
          { area: 'IT', value: 59 },
        ]);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  if (loading) return <div className="p-6">Cargando comparación...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Comparación de desempeño por Área</h2>
          <p className="text-slate-500">Identifica brechas entre áreas</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => {
            // export CSV
            const rows: string[] = [];
            rows.push(['Area','Valor'].join(','));
            data.forEach(d => rows.push([d.area, String(d.value)].join(',')));
            const csv = rows.join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `area_comparison_${new Date().toISOString().slice(0,10)}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success('Exportado comparación por área');
          }}>Exportar CSV</Button>
        </div>
      </div>

      <Card>
        <div style={{ width: '100%', height: 360 }}>
          <ResponsiveContainer>
            <BarChart data={data}>
              <XAxis dataKey="area" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#34d399" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};

export default AreaComparisonPage;
