import React, { useEffect, useState } from 'react';
import apiClient from '../../services/apiClient';

type Comment = { id: number; author: string; text: string; created_at: string };
type TicketDetailProps = { ticketId: number; onClose: () => void };

const TicketDetail: React.FC<TicketDetailProps> = ({ ticketId, onClose }) => {
  const [ticket, setTicket] = useState<any | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/api/support/tickets/${ticketId}/`);
      setTicket(res.data);
      const c = await apiClient.get(`/api/support/tickets/${ticketId}/comments/`);
      setComments(c.data || []);
    } catch (e) {
      // ignore
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchDetail(); }, [ticketId]);

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post(`/api/support/tickets/${ticketId}/comments/`, { text: newComment });
      setNewComment('');
      fetchDetail();
    } catch (err) {
      alert('No se pudo añadir comentario');
    }
  };

  if (loading) return <div className="p-4">Cargando detalle...</div>;
  if (!ticket) return <div className="p-4">Ticket no encontrado</div>;

  return (
    <div className="p-4 border rounded bg-white">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold">{ticket.title || ticket.titulo}</h3>
          <p className="text-sm text-slate-500">Estado: {ticket.status || ticket.estado}</p>
        </div>
        <button onClick={onClose} className="text-sm text-slate-500">Cerrar</button>
      </div>

      <div className="mt-4">
        <p className="text-sm text-slate-700">{ticket.description || ticket.descripcion || ''}</p>
      </div>

      <div className="mt-4">
        <h4 className="font-medium">Comentarios</h4>
        <div className="space-y-2 mt-2">
          {comments.map(c => (
            <div key={c.id} className="p-2 border rounded">
              <div className="text-xs text-slate-500">{c.author} • {c.created_at}</div>
              <div className="text-sm">{c.text}</div>
            </div>
          ))}
        </div>

        <form onSubmit={addComment} className="mt-3">
          <textarea className="w-full p-2 border" placeholder="Añadir comentario" value={newComment} onChange={e=>setNewComment(e.target.value)} required />
          <div className="mt-2"><button className="bg-brand-600 text-white px-3 py-1 rounded">Comentar</button></div>
        </form>
      </div>
    </div>
  );
};

export default TicketDetail;
