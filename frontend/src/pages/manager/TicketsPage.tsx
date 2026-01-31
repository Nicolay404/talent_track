import React, { useEffect, useState } from 'react';
import { LifeBuoy, MessageSquare, Clock, AlertCircle, Plus, Search, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { serviciosAPI } from '../../services/serviciosAPI';
import TicketDetail from './TicketDetail';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';

type Ticket = {
  id: string;
  titulo: string;
  estado: string;
  prioridad: string;
  fecha_creacion: string;
};

const TicketsPage: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [modalNuevoTicket, setModalNuevoTicket] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const [formTicket, setFormTicket] = useState({
    titulo: '',
    descripcion: '',
    prioridad: 'media'
  });

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const data = await serviciosAPI.soporte.listarTickets();
      setTickets(data);
      setError(null);
    } catch (e) {
      console.error('Error fetching tickets:', e);
      setError('Error al cargar tickets de soporte');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleCrearTicket = async () => {
    if (!formTicket.titulo || !formTicket.descripcion) {
      toast.error('Por favor completa los campos requeridos');
      return;
    }

    setEnviando(true);
    try {
      await serviciosAPI.soporte.crearTicket(formTicket);
      toast.success('Ticket creado exitosamente');
      setModalNuevoTicket(false);
      setFormTicket({ titulo: '', descripcion: '', prioridad: 'media' });
      fetchTickets();
    } catch (e) {
      toast.error('Error al crear el ticket');
    } finally {
      setEnviando(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (!status) return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400';
    switch (status.toLowerCase()) {
      case 'abierto': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'en_progreso':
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
        <Button className="flex items-center gap-2" onClick={() => setModalNuevoTicket(true)}>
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
            {error ? (
              <div className="p-12 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/20 text-red-600 mb-4">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Error de conexión</h3>
                <p className="text-slate-500 dark:text-slate-400 max-w-xs mx-auto mb-6">
                  No pudimos cargar tus tickets de soporte. Por favor, verifica tu conexión o intenta de nuevo.
                </p>
                <Button variant="outline" onClick={fetchTickets} className="flex items-center gap-2 mx-auto">
                  <Plus className="rotate-45" size={16} />
                  Reintentar
                </Button>
              </div>
            ) : tickets.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <MessageSquare size={48} className="mx-auto mb-3 opacity-20" />
                <p>No tienes solicitudes de soporte activas.</p>
              </div>
            ) : (
              tickets.map(t => (
                <div 
                  key={t.id} 
                  className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                  onClick={() => setSelectedTicketId(t.id)}
                >
                  <div className="flex gap-4 items-start">
                    <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500">
                      <MessageSquare size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white truncate max-w-md">
                        {t.titulo}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          {new Date(t.fecha_creacion).toLocaleDateString()}
                        </span>
                        <span>•</span>
                        <span>Ref: #{t.id.toString().slice(0, 8)}</span>
                        <span>•</span>
                        <span className={`font-medium ${t.prioridad === 'alta' ? 'text-red-500' : 'text-slate-500'}`}>
                          Prioridad: {t.prioridad}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(t.estado)}`}>
                      {t.estado}
                    </span>
                    <Button 
                      variant="ghost" 
                      size="sm"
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

      {/* Detail Modal */}
      {selectedTicketId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="w-full max-w-2xl">
             <TicketDetail 
              ticketId={selectedTicketId as any} 
              onClose={() => setSelectedTicketId(null)} 
            />
           </div>
        </div>
      )}

      {/* New Ticket Modal */}
      <Modal isOpen={modalNuevoTicket} onClose={() => setModalNuevoTicket(false)} title="Nueva Solicitud de Soporte">
        <div className="space-y-4">
          <Input 
            label="Asunto"
            placeholder="Ej: Problemas con el reporte de nómina"
            value={formTicket.titulo}
            onChange={(e) => setFormTicket({...formTicket, titulo: e.target.value})}
            required
          />
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Descripción del Problema
            </label>
            <textarea 
              className="w-full h-32 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
              placeholder="Describe detalladamente lo que sucede..."
              value={formTicket.descripcion}
              onChange={(e) => setFormTicket({...formTicket, descripcion: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Prioridad
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['baja', 'media', 'alta'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFormTicket({...formTicket, prioridad: p})}
                  className={`py-2 text-sm font-medium rounded-lg border transition-all ${
                    formTicket.prioridad === p 
                      ? 'bg-brand-600 border-brand-600 text-white shadow-sm' 
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => setModalNuevoTicket(false)}>
              Cancelar
            </Button>
            <Button className="flex-1" onClick={handleCrearTicket} isLoading={enviando}>
              Enviar Solicitud
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TicketsPage;
