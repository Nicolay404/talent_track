import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Key, Save, Eye, EyeOff, ArrowLeft, Globe, RefreshCcw, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { toast } from 'react-toastify';
import { servicioConfiguracion } from '../../services/serviciosExtendidos';

const ConfiguracionAPIKeys: React.FC = () => {
  const navigate = useNavigate();
  const [keys, setKeys] = useState({
    exchangerate_api_key: '',
    nager_date_api_key: '',
  });
  const [showExchangeKey, setShowExchangeKey] = useState(false);
  const [showNagerKey, setShowNagerKey] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarKeys();
  }, []);

  const cargarKeys = async () => {
    try {
      setCargando(true);
      const data = await servicioConfiguracion.obtenerConfiguracionSistema();
      setKeys({
        exchangerate_api_key: data.exchangerate_api_key || '',
        nager_date_api_key: data.nager_date_api_key || '',
      });
    } catch (error) {
      console.error('Error al cargar API Keys:', error);
      toast.error('No se pudieron cargar las API Keys');
    } finally {
      setCargando(false);
    }
  };

  const handleGuardar = async () => {
    try {
      setGuardando(true);
      // Obtenemos la config actual para no sobreescribir otros campos
      const currentConfig = await servicioConfiguracion.obtenerConfiguracionSistema();
      
      const payload = {
        ...currentConfig,
        exchangerate_api_key: keys.exchangerate_api_key,
        nager_date_api_key: keys.nager_date_api_key,
      };

      await servicioConfiguracion.actualizarConfiguracionSistema(payload);
      toast.success('API Keys actualizadas correctamente. El cambio ha sido auditado.');
      
      setTimeout(() => navigate('/superadmin/dashboard'), 1500);
    } catch (error) {
      console.error('Error al guardar API Keys:', error);
      toast.error('Error al actualizar las configuraciones');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6 max-w-4xl mx-auto p-4">
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Configuración de API Keys</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Gestiona las llaves de acceso a proveedores externos de datos</p>
        </div>
      </div>

      {/* Glassmorphism Container */}
      <div className="relative overflow-hidden group">
        {/* Background blobs for glass effect */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl group-hover:bg-brand-500/20 transition-colors duration-700"></div>
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-red-500/10 rounded-full blur-3xl group-hover:bg-red-500/20 transition-colors duration-700"></div>

        <div className="relative z-10 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border border-white/20 dark:border-slate-800/50 rounded-2xl p-8 shadow-2xl overflow-hidden">
          <div className="space-y-8">
            {/* ExchangeRate API Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-lg">
                  <RefreshCcw size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">ExchangeRate-API</h3>
                  <p className="text-xs text-slate-500">Utilizada para la sincronización automática de catálogos de monedas.</p>
                </div>
              </div>
              
              <div className="relative">
                <input
                  type={showExchangeKey ? "text" : "password"}
                  value={keys.exchangerate_api_key}
                  onChange={(e) => setKeys({ ...keys, exchangerate_api_key: e.target.value })}
                  placeholder="v6/xxxxxxxxxxxx"
                  className="w-full bg-slate-50/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 pr-12 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all font-mono text-sm dark:text-white"
                />
                <button 
                  type="button"
                  onClick={() => setShowExchangeKey(!showExchangeKey)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showExchangeKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Nager.Date API Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-lg">
                  <Globe size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">Nager.Date API (Opcional)</h3>
                  <p className="text-xs text-slate-500">Utilizada para la importación de feriados nacionales e internacionales.</p>
                </div>
              </div>
              
              <div className="relative">
                <input
                  type={showNagerKey ? "text" : "password"}
                  value={keys.nager_date_api_key}
                  onChange={(e) => setKeys({ ...keys, nager_date_api_key: e.target.value })}
                  placeholder="Key opcional para planes Premium de Nager.Date"
                  className="w-full bg-slate-50/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 pr-12 focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all font-mono text-sm dark:text-white"
                />
                <button 
                  type="button"
                  onClick={() => setShowNagerKey(!showNagerKey)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showNagerKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Aviso de Auditoría */}
            <div className="flex items-start gap-3 p-4 bg-orange-50 dark:bg-orange-950/20 rounded-xl border border-orange-100 dark:border-orange-900/30">
              <ShieldCheck className="text-orange-600 mt-0.5" size={18} />
              <div className="text-xs text-orange-800 dark:text-orange-300">
                <p className="font-bold mb-1">Registro de Seguridad</p>
                <p>Cualquier cambio en estas llaves será registrado en el Log de Auditoría como <code className="bg-orange-100 dark:bg-orange-900/40 px-1 rounded">UPDATE_CONFIG</code> indicando el usuario y la fecha.</p>
              </div>
            </div>

            {/* Acciones */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
              <Button 
                variant="outline" 
                onClick={() => navigate(-1)}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleGuardar}
                disabled={guardando}
                className="gap-2 px-8"
              >
                <Save size={18} />
                {guardando ? 'Guardando...' : 'Guardar Llaves'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfiguracionAPIKeys;
