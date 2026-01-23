import React, { useEffect, useState } from 'react';
import { LifeBuoy, MessageSquare, Clock, AlertCircle, Plus, Search } from 'lucide-react';
import apiClient, { API_URL } from '../../services/apiClient';
import TicketDetail from './TicketDetail';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

type Ticket = {
  id: number;
  title: string;
  status: string;
  priority: string;
  created_at: string;
};

const TicketsPage: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);

  const mockTickets: Ticket[] = [
    { id: 101, title: 'Error al cargar reporte de asistencia', status: 'Abierto', priority: 'Alta', created_at: new Date().toISOString() },
    { id: 102, title: 'No puedo ver el botón de aprobación', status: 'En Progreso', priority: 'Media', created_at: new Date().toISOString() },
    { id: 103, title: 'Solicitud de capacitación en módulo RRHH', status: 'Cerrado', priority: 'Baja', created_at: new Date().toISOString() },
  ];

  const fetchTickets = async () => {
    setLoading(true);
    try {
      // Intentamos obtener tickets del backend (posible ruta futura)
      const res = await apiClient.get<Ticket[]>('/api/core/tickets/');
      setTickets(res.data || []);
      setError(null);
    } catch (e) {
      const err = e as any;
      // Si backend no existe (404), usamos mocks pero notificamos sutilmente en consola
      if (err?.response?.status === 404) {
        console.warn('Support API not implemented yet, using mock data');
        setTickets(mockTickets);
        setError(null);
      } else {
        setError('Error de conexión con el servidor de soporte');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'abierto': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'en progreso': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
      case 'cerrado': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <LifeBuoy className="text-brand-600" size={28} />
            Centro de Soporte
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            Gestiona tus consultas técnicas y reportes de errores
          </p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus size={18} />
          Nueva Solicitud
        </Button>
      </div>

      {/* Main Content */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600 mx-auto mb-4"></div>
            <p className="text-slate-500">Cargando solicitudes...</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 flex items-center gap-2 border-b border-red-100 dark:border-red-900/30">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {tickets.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <MessageSquare size={48} className="mx-auto mb-3 opacity-20" />
                <p>No tienes solicitudes de soporte activas.</p>
              </div>
            ) : (
              tickets.map(t => (
                <div 
                  key={t.id} 
                  className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex gap-4 items-start">
                    <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500">
                      <MessageSquare size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white truncate max-w-md">
                        {t.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          {new Date(t.created_at).toLocaleDateString()}
                        </span>
                        <span>•</span>
                        <span>Ref: #{t.id}</span>
                        <span>•</span>
                        <span className={`font-medium ${t.priority === 'Alta' ? 'text-red-500' : 'text-slate-500'}`}>
                          Prioridad: {t.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(t.status)}`}>
                      {t.status}
                    </span>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setSelectedTicketId(t.id)}
                      className="text-brand-600 hover:text-brand-700 dark:text-brand-400"
                    >
                      Ver Detalle
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </Card>

      {/* Modal / Overlay for details */}
      {selectedTicketId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="w-full max-w-2xl">
             <TicketDetail 
              ticketId={selectedTicketId} 
              onClose={() => setSelectedTicketId(null)} 
            />
           </div>
        </div>
      )}
    </div>
  );
};

export default TicketsPage;
