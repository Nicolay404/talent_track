import React, { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import { servicioMetricas, servicioAuditoria } from '../../services/serviciosExtendidos';
import { Button } from '../../components/ui/Button';
import { toast } from 'react-toastify';

const RiskDetectionPage: React.FC = () => {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [usandoFallback, setUsandoFallback] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      setLoading(true);
      try {
        const metrics = await servicioMetricas.listarMetricas();
        const audit = await servicioAuditoria.listarLogs();
        // simple rule: any metric with value < threshold => riesgo
        const found = (metrics || []).filter((m: any) => Number(m.valor || m.value || 100) < 50).map((m: any) => ({ id: m.id || m.key, title: m.nombre || m.key || 'Métrica', severity: 'high', value: m.valor || m.value }));
        setAlerts(found.concat(((audit || []).slice(0,3) || []).map((a: any) => ({ id: a.id, title: a.action, severity: 'medium', value: a.value || a.detail || '' }))));
      } catch (e) {
        console.warn('No se pudieron cargar datos de riesgos', e);
        setUsandoFallback(true);
        setAlerts([{ id: 'sim1', title: 'Atraso en entregas', severity: 'high', value: '' }]);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, []);

  const acknowledge = (id: any) => {
    setAlerts((prev) => prev.filter(a => a.id !== id));
    toast.info('Alerta marcada como atendida');
  };

  const exportCSV = () => {
    const rows: string[] = [];
    rows.push(['ID','Titulo','Severidad','Valor'].join(','));
    alerts.forEach(a => rows.push([String(a.id), String(a.title), String(a.severity), String(a.value ?? '')].join(',')));
    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `risk_alerts_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Exportadas alertas de riesgo');
  };

  if (loading) return <div className="p-6">Cargando riesgos...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Riesgos en Cumplimiento</h2>
          <p className="text-sm text-slate-500">Alertas y clasificación de riesgo</p>
          <div className="flex items-center gap-2">
            {usandoFallback && <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded">Datos simulados</span>}
            <Button variant="outline" size="sm" onClick={exportCSV}>Exportar CSV</Button>
          </div>
      </div>

      <Card>
        <ul className="space-y-3">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-center justify-between">
              <div>
                <div className="font-medium">{a.title}</div>
                <div className="text-xs text-slate-500">Severidad: {a.severity}</div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => acknowledge(a.id)}>Atender</Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default RiskDetectionPage;
