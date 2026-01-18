import React, { useEffect, useState } from 'react';
import { servicioAlertas } from '../../services/serviciosExtendidos';

type AlertItem = { id: string; level: string; message: string; created_at?: string };

const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [message, setMessage] = useState('');
  const [level, setLevel] = useState('info');

  const fetch = async () => {
    try {
      const res = await servicioAlertas.listarAlertas();
      const mapped = (res || []).map((a: any) => ({
        id: a.id,
        level: a.prioridad || a.level || 'info',
        message: a.descripcion || a.mensaje || a.titulo || '',
        created_at: a.creado_el || a.created_at || '',
      }));
      setAlerts(mapped);
    } catch (e) {
      // ignore
    }
  };

  useEffect(()=>{ fetch(); }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await servicioAlertas.crearAlerta({ titulo: message, descripcion: message, prioridad: level });
      setMessage(''); fetch();
    } catch (err) {
      alert('No se pudo enviar alerta (backend)');
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Alertas inmediatas</h2>
      <form onSubmit={send} className="mb-6 space-y-2">
        <select value={level} onChange={e=>setLevel(e.target.value)} className="p-2 border">
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>
        <textarea className="w-full p-2 border" placeholder="Mensaje corto" value={message} onChange={e=>setMessage(e.target.value)} required />
        <div><button className="bg-red-600 text-white px-4 py-2 rounded">Enviar alerta</button></div>
      </form>

      <div className="space-y-2">
        {alerts.map(a=> (
          <div key={a.id} className="p-3 border rounded bg-white">
            <div className="font-semibold">{a.level.toUpperCase()}</div>
            <div className="text-sm">{a.message}</div>
            <div className="text-xs text-slate-400">{a.created_at}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AlertsPage;
