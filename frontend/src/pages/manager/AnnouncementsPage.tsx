import React, { useEffect, useState } from 'react';
import apiClient, { API_URL } from '../../services/apiClient';
import { servicioEmpresas } from '../../services/serviciosAPI';

type Announcement = {
  id: string;
  title: string;
  body: string;
  author?: string;
  created_at?: string;
};

const AnnouncementsPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [attachments, setAttachments] = useState<FileList | null>(null);
  const [recipientType, setRecipientType] = useState<'todos' | 'empresa' | 'lista'>('todos');
  const [empresas, setEmpresas] = useState<any[]>([]);
  const [empresaId, setEmpresaId] = useState<string | null>(null);
  const [emailsList, setEmailsList] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<Announcement[]>('/api/manager/announcements/');
      setAnnouncements(res.data || []);
    } catch (e) {
      setError('No se pudo cargar comunicados (backend).');
    } finally {
      setLoading(false);
    }
  };

  const loadEmpresas = async () => {
    try {
      const datos = await servicioEmpresas.listarEmpresas();
      setEmpresas(datos || []);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => { fetchAnnouncements(); }, []);

  useEffect(() => { loadEmpresas(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('body', body);
      fd.append('recipient_type', recipientType);
      if (recipientType === 'empresa' && empresaId) fd.append('empresa_id', empresaId);
      if (recipientType === 'lista' && emailsList) fd.append('emails', emailsList);
      if (attachments) {
        Array.from(attachments).forEach((f) => fd.append('files', f));
      }
      await apiClient.post(`${API_URL}/api/manager/announcements/`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setTitle(''); setBody('');
      fetchAnnouncements();
    } catch (err) {
      setError('Error al crear comunicado');
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Comunicados</h2>
      <form onSubmit={handleCreate} className="space-y-2 mb-6">
        <input className="w-full p-2 border" placeholder="Título" value={title} onChange={e=>setTitle(e.target.value)} required />
        <textarea className="w-full p-2 border" placeholder="Cuerpo" value={body} onChange={e=>setBody(e.target.value)} required />
        <div className="flex flex-col gap-2">
          <label className="text-sm">Adjuntos (PDF/IMG/DOCX)</label>
          <input type="file" multiple onChange={e=>setAttachments(e.target.files)} />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm">Destinatarios</label>
          <select value={recipientType} onChange={e=>setRecipientType(e.target.value as any)} className="p-2 border w-full">
            <option value="todos">Todos</option>
            <option value="empresa">Por empresa</option>
            <option value="lista">Lista de emails</option>
          </select>
          {recipientType === 'empresa' && (
            <select value={empresaId || ''} onChange={e=>setEmpresaId(e.target.value || null)} className="p-2 border w-full">
              <option value="">Selecciona una empresa</option>
              {empresas.map(emp => <option key={emp.id} value={emp.id}>{emp.name || emp.razon_social || emp.nombre}</option>)}
            </select>
          )}
          {recipientType === 'lista' && (
            <textarea className="w-full p-2 border" placeholder="emails separados por coma" value={emailsList} onChange={e=>setEmailsList(e.target.value)} />
          )}
        </div>
        <div>
          <button className="bg-brand-600 text-white px-4 py-2 rounded">Publicar comunicado</button>
        </div>
      </form>

      {loading ? <p>Cargando...</p> : (
        <div className="space-y-3">
          {error && <div className="text-red-600">{error}</div>}
          {announcements.length === 0 && <p className="text-slate-500">No hay comunicados.</p>}
          {announcements.map(a => (
            <div key={a.id} className="p-3 border rounded bg-white">
              <h3 className="font-semibold">{a.title}</h3>
              <p className="text-sm text-slate-600">{a.body}</p>
              <div className="text-xs text-slate-400">Publicado: {a.created_at}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementsPage;
