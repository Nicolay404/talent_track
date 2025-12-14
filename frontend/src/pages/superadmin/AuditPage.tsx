import React, { useEffect, useState } from 'react';
import apiClient from '../../services/apiClient';
import { DashboardShell } from '../../components/layout/DashboardShell';

export type LogAuditoria = {
  id: string;
  empresa_id: string | null;
  usuario_id: string | null;
  accion: string | null;
  entidad: string | null;
  entidad_id: string | null;
  detalles: unknown;
  fecha: string;
  ip: string | null;
};

const AuditPage: React.FC = () => {
  const [logs, setLogs] = useState<LogAuditoria[]>([]);

  useEffect(() => {
    const load = async () => {
      const { data } = await apiClient.get<LogAuditoria[]>('/api/auditoria/');
      setLogs(data);
    };
    void load();
  }, []);

  return (
    <DashboardShell>
      <div className="glass-card p-6">
        <h2 className="mb-3 text-lg font-semibold">Auditoría global</h2>
        <div className="max-h-[520px] overflow-auto text-sm">
          <table className="min-w-full divide-y divide-slate-800/80 text-xs">
            <thead className="bg-slate-900/80">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-slate-300">Fecha</th>
                <th className="px-3 py-2 text-left font-medium text-slate-300">Acción</th>
                <th className="px-3 py-2 text-left font-medium text-slate-300">Entidad</th>
                <th className="px-3 py-2 text-left font-medium text-slate-300">Empresa</th>
                <th className="px-3 py-2 text-left font-medium text-slate-300">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 bg-slate-950/40">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2 text-[11px] text-slate-300">
                    {new Date(l.fecha).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-[11px] text-slate-100">{l.accion ?? '—'}</td>
                  <td className="px-3 py-2 text-[11px] text-slate-200">
                    {l.entidad ?? '—'} {l.entidad_id ? `#${l.entidad_id}` : ''}
                  </td>
                  <td className="px-3 py-2 text-[11px] text-slate-400">{l.empresa_id ?? '—'}</td>
                  <td className="px-3 py-2 text-[11px] text-slate-400">{l.ip ?? '—'}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-[11px] text-slate-500">
                    No hay registros de auditoría por ahora.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
};

export default AuditPage;
