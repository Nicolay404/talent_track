import React, { useState, useEffect } from 'react';
import { Info, AlertTriangle, AlertCircle, Octagon, Bell, X } from 'lucide-react';
import apiClient from '../../services/apiClient';

interface SystemBanner {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: 'info' | 'warning' | 'error' | 'critical';
  requiere_accion: boolean;
  mostrar_contador: boolean;
}

const ActiveBanners: React.FC = () => {
  const [banners, setBanners] = useState<SystemBanner[]>([]);
  const [bannersOcultos, setBannersOcultos] = useState<string[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const response = await apiClient.get('/api/core/active-banners/');
        setBanners(response.data);
      } catch (error) {
        console.error('Error fetching banners:', error);
      } finally {
        setCargando(false);
      }
    };
    fetchBanners();
  }, []);

  const bannersVisibles = banners.filter(b => !bannersOcultos.includes(b.id));

  const getIconoBanner = (tipo: string) => {
    switch (tipo) {
      case 'info': return <Info size={18} />;
      case 'warning': return <AlertTriangle size={18} />;
      case 'error': return <AlertCircle size={18} />;
      case 'critical': return <Octagon size={18} />;
      default: return <Bell size={18} />;
    }
  };

  const manejarOcultarBanner = (id: string) => {
    setBannersOcultos(prev => [...prev, id]);
  };

  if (cargando || bannersVisibles.length === 0) return null;

  return (
    <div className="space-y-3 mb-6 animate-fade-in">
      {bannersVisibles.map((banner) => {
        const esCritico = banner.tipo === 'critical' || banner.tipo === 'error';
        
        const baseClasses =
          banner.tipo === 'info'
            ? 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800'
            : banner.tipo === 'warning'
            ? 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800'
            : banner.tipo === 'error'
            ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800'
            : 'bg-red-600 text-white border-red-700 font-bold shadow-lg animate-pulse';

        return (
          <div
            key={banner.id}
            className={`border rounded-xl px-4 py-3 shadow-sm flex items-start gap-3 transition-all ${baseClasses}`}
          >
            <div className="mt-0.5">
              {getIconoBanner(banner.tipo)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm leading-tight mb-0.5">{banner.titulo}</p>
              <p className="text-sm opacity-90">{banner.mensaje}</p>
            </div>
            {!esCritico && (
              <button 
                onClick={() => manejarOcultarBanner(banner.id)}
                className="p-1 hover:bg-black/10 rounded-full transition-colors flex-shrink-0"
                title="Cerrar aviso"
              >
                <X size={14} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ActiveBanners;
