import React, { useEffect, useState } from 'react';
import apiClient from '../../services/apiClient';

type Survey = { id: string; title: string; anonymous?: boolean };

const SurveysPage: React.FC = () => {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [title, setTitle] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<Survey[]>('/api/feedback/surveys/');
      setSurveys(res.data || []);
    } catch (e) {
      // ignore
    } finally { setLoading(false); }
  };

  useEffect(()=>{ fetch(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/api/feedback/surveys/', { title, anonymous });
      setTitle(''); setAnonymous(false); fetch();
    } catch (err) {
      alert('No se pudo crear encuesta (backend).');
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Encuestas internas</h2>
      <form onSubmit={create} className="mb-6 space-y-2">
        <input className="w-full p-2 border" placeholder="Título de encuesta" value={title} onChange={e=>setTitle(e.target.value)} required />
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={anonymous} onChange={e=>setAnonymous(e.target.checked)} /> Anónima
        </label>
        <div><button className="bg-brand-600 text-white px-4 py-2 rounded">Crear encuesta</button></div>
      </form>

      {loading ? <p>Cargando...</p> : (
        <div className="space-y-2">
          {surveys.map(s=> (
            <div key={s.id} className="p-3 border rounded bg-white">
              <div className="font-semibold">{s.title}</div>
              <div className="text-xs text-slate-500">Anónima: {s.anonymous ? 'Sí' : 'No'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SurveysPage;
