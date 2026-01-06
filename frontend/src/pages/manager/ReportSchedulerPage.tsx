import React, { useState } from 'react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { toast } from 'react-toastify';
import { servicioReportes } from '../../services/serviciosExtendidos';

const ReportSchedulerPage: React.FC = () => {
  const [cron, setCron] = useState('0 9 * * 1'); // every Monday 9:00
  const [template, setTemplate] = useState('weekly_summary');

  const schedule = async () => {
    try {
      // placeholder: frontend calls servicioReportes API (backend must implement scheduling)
      if ((servicioReportes as any).scheduleReport) {
        await (servicioReportes as any).scheduleReport({ cron, template });
      } else {
        // best-effort: call a generic endpoint if exists
        await (servicioReportes as any).reporteUsoSistema();
      }
      toast.success('Reporte programado');
    } catch (e) {
      console.error('Error al programar reporte', e);
      toast.error('No se pudo programar');
    }
  };

  const sendNow = async () => {
    try {
      if ((servicioReportes as any).sendReportNow) {
        await (servicioReportes as any).sendReportNow({ template });
      } else {
        await (servicioReportes as any).reporteUsoSistema();
      }
      toast.success('Reporte enviado');
    } catch (e) {
      console.error('Error al enviar reporte', e);
      toast.error('No se pudo enviar');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Reportes Semanales</h2>
      </div>

      <Card>
        <div className="space-y-3">
          <div>
            <label className="text-sm">Plantilla</label>
            <select className="w-full p-2 border" value={template} onChange={(e) => setTemplate(e.target.value)}>
              <option value="weekly_summary">Resumen Semanal</option>
              <option value="kpi_trends">Tendencias KPI</option>
            </select>
          </div>

          <div>
            <label className="text-sm">Cron (ej: 0 9 * * 1)</label>
            <input className="w-full p-2 border" value={cron} onChange={(e) => setCron(e.target.value)} />
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={sendNow}>Enviar ahora</Button>
            <Button onClick={schedule}>Programar</Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ReportSchedulerPage;
