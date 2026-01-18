import React, { useEffect, useState } from 'react';
import apiClient, { API_URL } from '../../services/apiClient';
import TicketDetail from './TicketDetail';

type Ticket = {
  id: number;
  title: string;
  status: string;
  priority?: string;
};

const TicketsPage: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);

  const mockTickets: Ticket[] = [
    { id: 101, title: 'No puedo iniciar sesión (mock)', status: 'Abierto', priority: 'Alta' },
    { id: 102, title: 'Reporte: error en nómina (mock)', status: 'En Progreso', priority: 'Media' },
    { id: 103, title: 'Solicitud: acceso a módulo X (mock)', status: 'Cerrado', priority: 'Baja' },
  ];

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<Ticket[]>('/api/support/tickets/');
      setTickets(res.data || []);
    } catch (e) {
      const err = e as any;
      // Si backend no existe o hay 403, precargar datos mock para no romper la UI
      if (err?.response?.status === 404 || err?.response?.status === 403) {
        // Registrar en consola y mostrar datos ficticios
        // eslint-disable-next-line no-console
        console.warn('Tickets endpoint unavailable — cargando datos mock para UI', err?.response?.status);
        setTickets(mockTickets);
        setError(null);
      } else {
        setError('No se pudo cargar tickets');
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchTickets(); }, []);

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Solicitudes de soporte</h2>
      {loading ? <p>Cargando...</p> : (
        <div className="space-y-3">
          {error && (
            <div className="text-red-600">
              <div>{error}</div>
              <div className="text-sm text-slate-400 mt-1">URL solicitada: {API_URL}/api/support/tickets/</div>
            </div>
          )}
          {tickets.length === 0 && <p className="text-slate-500">No hay solicitudes.</p>}
          {/* Botón para cargar datos de ejemplo en frontend (útil mientras backend no exista) */}
          {tickets.length === 0 && !loading && (
            <div className="mt-2">
              <button
                onClick={() => {
                  // Datos mock para desarrollo
                  setTickets([
                    { id: 1, title: 'No puedo iniciar sesión', status: 'Abierto', priority: 'Alta' },
                    { id: 2, title: 'Error en tiempos', status: 'En Progreso', priority: 'Media' },
                  ]);
                  setError(null);
                }}
                className="text-sm px-3 py-2 bg-slate-700 text-white rounded"
              >Cargar ejemplo</button>
            </div>
          )}
          {tickets.map(t => (
            <div
              key={t.id}
              className="p-3 border rounded bg-slate-800 border-slate-700 flex justify-between items-center"
            >
              <div>
                <h3 className="font-semibold text-white">{t.title}</h3>
                <div className="text-xs text-slate-300">Prioridad: {t.priority} • Estado: {t.status}</div>
              </div>
              <div>
                <button
                  onClick={() => setSelectedTicketId(t.id)}
                  className="text-sm text-brand-400 hover:text-brand-300"
                >
                  Ver / Comentar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedTicketId && (
        <div className="mt-4">
          <TicketDetail ticketId={selectedTicketId} onClose={() => setSelectedTicketId(null)} />
        </div>
      )}
    </div>
  );
};

export default TicketsPage;
