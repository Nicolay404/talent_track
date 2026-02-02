import React, { useState, useEffect } from 'react';
import { BarChart2, CheckCircle, AlertCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';
import { User, KPI } from '../../types';

const KPIsPage: React.FC = () => {
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [cargando, setCargando] = useState(true);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [selectedMember, setSelectedMember] = useState<string>('');
  const [threshold, setThreshold] = useState<number>(80);
  const [usandoFallback, setUsandoFallback] = useState(false);

  useEffect(() => {
    cargarTeam();
    cargarKPIs();
  }, []);

  useEffect(() => {
    // recargar KPIs si cambia el miembro seleccionado
    cargarKPIs();
  }, [selectedMember]);

  const cargarKPIs = async () => {
    try {
      setCargando(true);
      const usuarioId = selectedMember || undefined;
      const datos = await serviciosAPI.dashboard.obtenerKPIs(usuarioId);
      if (!datos || (Array.isArray(datos) && datos.length === 0)) {
        // usar datos simulados si la API no devuelve KPIs
        setUsandoFallback(true);
        setKpis([
          { id: 'sim1', title: 'Productividad', current: 85, target: 100, unit: '%', status: 'Green' } as any,
          { id: 'sim2', title: 'Asistencia', current: 92, target: 100, unit: '%', status: 'Green' } as any,
          { id: 'sim3', title: 'Satisfacción', current: 78, target: 100, unit: '%', status: 'Yellow' } as any,
        ]);
      } else {
        setKpis(datos || []);
      }
    } catch (error) {
      console.error('Error al cargar KPIs:', error);
      setUsandoFallback(true);
      setKpis([
        { id: 'sim1', title: 'Productividad', current: 85, target: 100, unit: '%', status: 'Green' } as any,
        { id: 'sim2', title: 'Asistencia', current: 92, target: 100, unit: '%', status: 'Green' } as any,
        { id: 'sim3', title: 'Satisfacción', current: 78, target: 100, unit: '%', status: 'Yellow' } as any,
      ]);
    } finally {
      setCargando(false);
    }
  };
  const cargarTeam = async () => {
    try {
      const usuarios = await serviciosAPI.usuarios.listarUsuarios();
      const equipo = usuarios.filter((u: User) => u.roles?.some((r: any) => r.nombre === 'empleado'));
      setTeamMembers(equipo);
    } catch (e) {
      console.warn('No se pudo cargar el equipo:', e);
    }
  };

  const obtenerProgreso = (k: KPI) => {
    if (!k.target || k.target === 0) return 0;
    const prog = Math.min(100, Math.round(((k.current ?? 0) / k.target) * 100));
    return prog;
  };


  const esIncumplimiento = (k: KPI) => {
    const prog = obtenerProgreso(k);
    return prog < threshold;
  };

  const exportKPIs = () => {
    const rows: string[] = [];
    rows.push(['KPI','Usuario','Actual','Meta','Progreso%','Incumplimiento'].join(','));
        kpis.forEach((k) => {
          const usuario = teamMembers.find(t => t.id === (k.userId || (k as any).usuario_id || selectedMember));
          const nombre = usuario ? `${usuario.nombres || usuario.first_name || ''} ${usuario.apellidos || usuario.last_name || ''}`.trim() : ((k as any).userName || (k as any).usuario || '');
          const prog = obtenerProgreso(k);
          rows.push([k.title || '', nombre, String(k.current ?? ''), String(k.target ?? ''), String(prog), esIncumplimiento(k) ? 'SI' : 'NO'].join(','));
    });
    const csv = rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kpis_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="ml-4 flex items-center gap-2">
        <label className="text-sm text-slate-400 dark:text-slate-300">Umbral incumplimiento:</label>
        <input
          type="number"
          min={0}
          max={100}
          className="w-20 px-2 py-1 rounded-md bg-white text-slate-900 border border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700"
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
        />
      </div>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">KPIs del Equipo</h2>
          <p className="text-slate-500 dark:text-slate-400">Revisa metas y avances</p>
        </div>
        <div className="flex items-center gap-3">
          {usandoFallback && <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded">Datos simulados</span>}
          <Button variant="outline" size="sm" onClick={exportKPIs}>Exportar CSV</Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <label className="text-sm text-slate-600">Filtrar por miembro:</label>
        <select
          className="px-3 py-2 border rounded-md bg-white text-slate-900 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700"
          value={selectedMember}
          onChange={(e) => setSelectedMember(e.target.value)}
        >
          <option value="">-- Todos --</option>
          {teamMembers.map((m) => (
            <option key={m.id} value={m.id}>{`${m.nombres || m.first_name || ''} ${m.apellidos || m.last_name || ''}`.trim() || m.email}</option>
          ))}
        </select>
        <Button variant="outline" size="sm" onClick={cargarKPIs}>Refrescar</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {kpis.map((k) => (
          <Card key={k.id} className={`p-4 bg-slate-800 dark:bg-slate-800 ${esIncumplimiento(k) ? 'ring-2 ring-red-200 dark:ring-red-900' : ''}`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm text-slate-500">{k.title}</p>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{k.target ?? '-'}</h3>
              </div>
              <div className="text-right">
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-sm font-semibold ${esIncumplimiento(k) ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                  {obtenerProgreso(k)}%
                </span>
              </div>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
              <div style={{ width: `${obtenerProgreso(k)}%` }} className={`h-2 rounded-full ${esIncumplimiento(k) ? 'bg-red-500' : 'bg-green-500'}`}></div>
            </div>
            <div className="mt-3 text-sm text-slate-500 flex items-center justify-between">
              <span>Actual: {k.current ?? '-'}</span>
              <span>Meta: {k.target ?? '-'}</span>
            </div>
                  {esIncumplimiento(k) && (
                    <div className="mt-3 text-sm text-red-600 flex items-center gap-2">
                <AlertCircle size={16} /> <span>Incumplimiento: revisar acciones</span>
              </div>
            )}
                </Card>
        ))}
      </div>
    </div>
  );
};

export default KPIsPage;
