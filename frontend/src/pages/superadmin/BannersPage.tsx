import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, Plus, Edit, Trash2, Eye, EyeOff, 
  Calendar, Clock, Monitor, AlertTriangle, Info 
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';
import { servicioEmpresas } from '../../services/serviciosAPI';

interface Banner {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: string;
  fecha_inicio: string;
  fecha_fin: string;
  activo: boolean;
  mostrar_countdown: boolean;
  requiere_confirmacion: boolean;
  target_audience?: 'GLOBAL' | 'SPECIFIC_COMPANIES';
  empresas?: string[];
}

const BannersPage: React.FC = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [bannersActivos, setBannersActivos] = useState<Banner[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modal, setModal] = useState(false);
  const [bannerActual, setBannerActual] = useState<Partial<Banner>>({});
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [empresas, setEmpresas] = useState<{ id: string; razon_social: string }[]>([]);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [bannersData, activosData, empresasData] = await Promise.all([
        serviciosExtendidos.banners.listarBanners(),
        serviciosExtendidos.banners.obtenerBannersActivos(),
        servicioEmpresas.listarEmpresas(),
      ]);
      setBanners(bannersData);
      setBannersActivos(activosData);
      setEmpresas(empresasData as any);
    } catch (error) {
      console.error('Error cargando banners:', error);
    } finally {
      setCargando(false);
    }
  };

  const handleNuevo = () => {
    setBannerActual({
      titulo: '',
      mensaje: '',
      tipo: 'informativo',
      fecha_inicio: '',
      fecha_fin: '',
      activo: true,
      mostrar_countdown: false,
      requiere_confirmacion: false,
    });
    setEditando(false);
    setModal(true);
  };

  const handleEditar = (banner: Banner) => {
    setBannerActual(banner);
    setEditando(true);
    setModal(true);
  };

  const handleGuardar = async () => {
    try {
      setGuardando(true);
      const payload: any = { ...bannerActual };

      const empresasIds = (bannerActual.empresas || []) as string[];
      if (empresasIds.length > 0) {
        payload.target_audience = 'SPECIFIC_COMPANIES';
        payload.empresas = empresasIds;
      } else {
        payload.target_audience = 'GLOBAL';
        payload.empresas = [];
      }

      if (editando && bannerActual.id) {
        await serviciosExtendidos.banners.actualizarBanner(bannerActual.id, payload);
      } else {
        await serviciosExtendidos.banners.crearBanner(payload);
      }
      setModal(false);
      cargarDatos();
    } catch (error) {
      console.error('Error guardando banner:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este banner?')) return;
    
    try {
      await serviciosExtendidos.banners.eliminarBanner(id);
      cargarDatos();
    } catch (error) {
      console.error('Error eliminando banner:', error);
    }
  };

  const handleToggleActivo = async (banner: Banner) => {
    try {
      await serviciosExtendidos.banners.actualizarBanner(banner.id, {
        ...banner,
        activo: !banner.activo,
      });
      cargarDatos();
    } catch (error) {
      console.error('Error actualizando banner:', error);
    }
  };

  const getIconoTipo = (tipo: string) => {
    const iconos: Record<string, React.ReactNode> = {
      'info': <Info className="text-blue-500" size={20} />,
      'warning': <AlertTriangle className="text-yellow-500" size={20} />,
      'error': <AlertCircle className="text-red-500" size={20} />,
      'critical': <AlertCircle className="text-red-600" size={20} />,
    };
    return iconos[tipo] || <Info size={20} />;
  };

  const getColorTipo = (tipo: string) => {
    const colores: Record<string, string> = {
      'info': 'bg-blue-100 text-blue-700 border-blue-200',
      'warning': 'bg-yellow-100 text-yellow-700 border-yellow-200',
      'error': 'bg-red-100 text-red-700 border-red-200',
      'critical': 'bg-red-100 text-red-800 border-red-300',
    };
    return colores[tipo] || 'bg-slate-100 text-slate-700';
  };

  const tiposBanner = [
    { codigo: 'info', nombre: 'Informativo' },
    { codigo: 'warning', nombre: 'Advertencia' },
    { codigo: 'error', nombre: 'Error' },
    { codigo: 'critical', nombre: 'Crítico' },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Monitor size={32} className="text-brand-600" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Banners de Mantenimiento</h2>
            <p className="text-slate-500 dark:text-slate-400">Gestión de avisos y notificaciones del sistema</p>
          </div>
        </div>
        <Button onClick={handleNuevo}>
          <Plus size={16} className="mr-1" /> Nuevo Banner
        </Button>
      </div>

      {/* Banners Activos Preview */}
      {bannersActivos.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Eye size={20} /> Vista Previa - Banners Activos
          </h3>
          {bannersActivos.map((banner) => (
            <div
              key={banner.id}
              className={`p-4 rounded-lg border ${getColorTipo(banner.tipo)}`}
            >
              <div className="flex items-start gap-3">
                {getIconoTipo(banner.tipo)}
                <div className="flex-1">
                  <h4 className="font-semibold">{banner.titulo}</h4>
                  <p className="text-sm mt-1">{banner.mensaje}</p>
                  {banner.mostrar_countdown && banner.fecha_fin && (
                    <div className="flex items-center gap-2 mt-2 text-sm">
                      <Clock size={14} />
                      <span>Hasta: {new Date(banner.fecha_fin).toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lista de Banners */}
      <Card title="Todos los Banners">
        {cargando ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          </div>
        ) : banners.length === 0 ? (
          <div className="text-center py-12">
            <Monitor size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No hay banners configurados</p>
            <Button onClick={handleNuevo} className="mt-4">
              <Plus size={16} className="mr-1" /> Crear Primer Banner
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Tipo</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Título</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Período</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Opciones</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {banners.map((banner) => (
                  <tr key={banner.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getIconoTipo(banner.tipo)}
                        <span className="capitalize">{banner.tipo}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium">{banner.titulo}</p>
                        <p className="text-sm text-slate-500 truncate max-w-xs">{banner.mensaje}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm">
                        <div className="flex items-center gap-1">
                          <Calendar size={12} className="text-slate-400" />
                          {new Date(banner.fecha_inicio).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1 text-slate-500">
                          <span>hasta</span>
                          {new Date(banner.fecha_fin).toLocaleDateString()}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {banner.mostrar_countdown && (
                          <span className="px-2 py-0.5 rounded text-xs bg-purple-100 text-purple-700">
                            Countdown
                          </span>
                        )}
                        {banner.requiere_confirmacion && (
                          <span className="px-2 py-0.5 rounded text-xs bg-indigo-100 text-indigo-700">
                            Confirmación
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleActivo(banner)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                          banner.activo
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {banner.activo ? (
                          <span className="flex items-center gap-1"><Eye size={12} /> Visible</span>
                        ) : (
                          <span className="flex items-center gap-1"><EyeOff size={12} /> Oculto</span>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleEditar(banner)}>
                          <Edit size={14} />
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleEliminar(banner.id)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal Banner */}
      <Modal
        isOpen={modal}
        onClose={() => setModal(false)}
        title={editando ? 'Editar Banner' : 'Nuevo Banner'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tipo de Banner
              </label>
              <select
                value={bannerActual.tipo || 'info'}
                onChange={(e) => setBannerActual({...bannerActual, tipo: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              >
                {tiposBanner.map((tipo) => (
                  <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Empresa Destino (opcional)
              </label>
              <select
                multiple
                value={(bannerActual.empresas as string[] | undefined) || []}
                onChange={(e) => {
                  const opciones = Array.from(e.target.selectedOptions).map(o => o.value);
                  setBannerActual({ ...bannerActual, empresas: opciones });
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 h-28"
              >
                {empresas.map((empresa) => (
                  <option key={empresa.id} value={empresa.id}>
                    {empresa.razon_social}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Si no seleccionas ninguna empresa, el banner será GLOBAL.
              </p>
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Título
              </label>
              <input
                type="text"
                value={bannerActual.titulo || ''}
                onChange={(e) => setBannerActual({...bannerActual, titulo: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="Título del banner"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mensaje
              </label>
              <textarea
                value={bannerActual.mensaje || ''}
                onChange={(e) => setBannerActual({...bannerActual, mensaje: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                rows={3}
                placeholder="Mensaje a mostrar..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fecha Inicio
              </label>
              <input
                type="datetime-local"
                value={bannerActual.fecha_inicio ? bannerActual.fecha_inicio.slice(0, 16) : ''}
                onChange={(e) => setBannerActual({...bannerActual, fecha_inicio: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fecha Fin
              </label>
              <input
                type="datetime-local"
                value={bannerActual.fecha_fin ? bannerActual.fecha_fin.slice(0, 16) : ''}
                onChange={(e) => setBannerActual({...bannerActual, fecha_fin: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bannerActual.activo ?? true}
                onChange={(e) => setBannerActual({...bannerActual, activo: e.target.checked})}
                className="rounded border-slate-300"
              />
              <span className="text-sm">Activo</span>
            </label>
            
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bannerActual.mostrar_countdown ?? false}
                onChange={(e) => setBannerActual({...bannerActual, mostrar_countdown: e.target.checked})}
                className="rounded border-slate-300"
              />
              <span className="text-sm">Mostrar Countdown</span>
            </label>
            
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bannerActual.requiere_confirmacion ?? false}
                onChange={(e) => setBannerActual({...bannerActual, requiere_confirmacion: e.target.checked})}
                className="rounded border-slate-300"
              />
              <span className="text-sm">Requiere Confirmación</span>
            </label>
          </div>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModal(false)}>Cancelar</Button>
          <Button onClick={handleGuardar} disabled={guardando}>
            {guardando ? 'Guardando...' : (editando ? 'Actualizar' : 'Crear')}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default BannersPage;
