import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, Plus, Edit, Trash2, Eye, EyeOff, 
  Calendar, Clock, Monitor, AlertTriangle, Info,
  Layout, Building2, ShieldCheck, Type, MessageSquare,
  ChevronRight, Save, X
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';
import { servicioEmpresas } from '../../services/serviciosAPI';
import { toast } from 'react-toastify';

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
  roles?: string[];
}

const BannersPage: React.FC = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [bannersActivos, setBannersActivos] = useState<Banner[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modal, setModal] = useState(false);
  const [bannerActual, setBannerActual] = useState<Partial<Banner>>({});
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [empresas, setEmpresas] = useState<{ id: string; name?: string; razon_social?: string; nombre_comercial?: string }[]>([]);
  const [roles, setRoles] = useState<{ id: any; nombre: string }[]>([]);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      
      // Cargamos cada cosa por separado para que un error en uno no rompa todo
      const fetchBanners = async () => {
        try { return await serviciosExtendidos.banners.listarBanners(); } 
        catch (e) { console.error('Error banners:', e); return []; }
      };
      
      const fetchActivos = async () => {
        try { return await serviciosExtendidos.banners.obtenerBannersActivos(); } 
        catch (e) { console.error('Error activos:', e); return []; }
      };

      const fetchEmpresas = async () => {
        try { return await servicioEmpresas.listarEmpresas(); } 
        catch (e) { console.error('Error empresas:', e); return []; }
      };

      const fetchRoles = async () => {
        try { return await serviciosExtendidos.rolesPermisos.listarRoles(); } 
        catch (e) { console.error('Error roles:', e); return []; }
      };

      const [bannersData, activosData, empresasData, rolesData] = await Promise.all([
        fetchBanners(),
        fetchActivos(),
        fetchEmpresas(),
        fetchRoles(),
      ]);

      setBanners(bannersData);
      setBannersActivos(activosData);
      setEmpresas(Array.isArray(empresasData) ? empresasData : []);
      setRoles(Array.isArray(rolesData) ? rolesData : []);
      
    } catch (error) {
      console.error('Error general cargando datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const handleNuevo = () => {
    setBannerActual({
      titulo: '',
      mensaje: '',
      tipo: 'info',
      fecha_inicio: new Date().toISOString().slice(0, 16),
      fecha_fin: new Date(Date.now() + 86400000).toISOString().slice(0, 16), // +1 día por defecto
      activo: true,
      mostrar_countdown: false,
      requiere_confirmacion: false,
      empresas: [],
      roles: [],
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
      
      // Convertir IDs de roles a números si vienen como strings del select múltiple
      const rolesAEnviar = (bannerActual.roles || []) as (string | number)[];
      payload.roles = rolesAEnviar.map(r => typeof r === 'string' ? parseInt(r, 10) : r).filter(r => !isNaN(r as number));

      if (editando && bannerActual.id) {
        await serviciosExtendidos.banners.actualizarBanner(bannerActual.id, payload);
        toast.success('Banner actualizado correctamente');
      } else {
        await serviciosExtendidos.banners.crearBanner(payload);
        toast.success('Nuevo banner publicado');
      }
      setModal(false);
      cargarDatos();
    } catch (error: any) {
      console.error('Error guardando banner:', error);
      toast.error('Error al guardar: ' + (error.response?.data?.detail || error.message));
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
        title={editando ? 'Editar Configuración de Banner' : 'Crear Nuevo Banner del Sistema'}
        size="lg"
      >
        <div className="space-y-6 pb-2">
          {/* Fila 1: Tipo y Audiencia */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <Layout size={16} className="text-brand-500" />
                Tipo de Comunicación
              </label>
              <div className="grid grid-cols-2 gap-2">
                {tiposBanner.map((tipo) => (
                  <button
                    key={tipo.codigo}
                    type="button"
                    onClick={() => setBannerActual({...bannerActual, tipo: tipo.codigo})}
                    className={`flex items-center justify-center px-3 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                      (bannerActual.tipo || 'info') === tipo.codigo
                        ? 'bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {getIconoTipo(tipo.codigo)}
                    <span className="ml-2">{tipo.nombre}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <Eye size={16} className="text-brand-500" />
                Estado Inicial
              </label>
              <div className="flex gap-4 p-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <label className="flex-1 flex items-center justify-center gap-2 p-2 rounded-lg cursor-pointer transition-all hover:bg-white dark:hover:bg-slate-800 has-[:checked]:bg-white dark:has-[:checked]:bg-slate-800 has-[:checked]:shadow-sm">
                  <input
                    type="checkbox"
                    checked={bannerActual.activo ?? true}
                    onChange={(e) => setBannerActual({...bannerActual, activo: e.target.checked})}
                    className="sr-only"
                  />
                  <div className={`w-3 h-3 rounded-full ${bannerActual.activo ? 'bg-green-500' : 'bg-slate-300'}`} />
                  <span className="text-xs font-medium uppercase tracking-wider">{bannerActual.activo ? 'Publicado' : 'Borrador'}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Fila 2: Segmentación */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 dark:bg-slate-900/30 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <Building2 size={16} className="text-brand-500" />
                Empresas Destino
              </label>
              <select
                multiple
                value={(bannerActual.empresas as string[] | undefined) || []}
                onChange={(e) => {
                  const opciones = Array.from(e.target.selectedOptions).map(o => o.value);
                  setBannerActual({ ...bannerActual, empresas: opciones });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-brand-500/20 outline-none h-32 transition-all scrollbar-thin"
              >
                {empresas.map((empresa) => (
                  <option key={empresa.id} value={empresa.id} className="py-1 px-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                    {empresa.name || empresa.razon_social || empresa.nombre_comercial || `Empresa ${empresa.id.slice(0, 5)}`}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 italic">
                Mantén presionado Ctrl (Windows) o Cmd (Mac) para selección múltiple. Vacío = Global.
              </p>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <ShieldCheck size={16} className="text-brand-500" />
                Filtro por Roles
              </label>
              <select
                multiple
                value={(bannerActual.roles as any[] | undefined) || []}
                onChange={(e) => {
                  const opciones = Array.from(e.target.selectedOptions).map(o => o.value);
                  setBannerActual({ ...bannerActual, roles: opciones });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-brand-500/20 outline-none h-32 transition-all scrollbar-thin"
              >
                {roles.map((rol) => (
                  <option key={rol.id} value={rol.id.toString()} className="py-1 px-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                    {rol.nombre}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 italic">
                Si no seleccionas ninguno, se mostrará a todos los roles de la empresa.
              </p>
            </div>
          </div>

          {/* Fila 3: Contenido */}
          <div className="space-y-4">
            <Input
              label="Título del Banner"
              placeholder="Ej: Mantenimiento Programado"
              value={bannerActual.titulo || ''}
              onChange={(e) => setBannerActual({...bannerActual, titulo: e.target.value})}
            />
            
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 ml-1">
                <MessageSquare size={14} />
                Cuerpo del Mensaje
              </label>
              <textarea
                value={bannerActual.mensaje || ''}
                onChange={(e) => setBannerActual({...bannerActual, mensaje: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-brand-500/20 outline-none min-h-[100px] transition-all"
                placeholder="Explica brevemente el motivo de este aviso..."
              />
            </div>
          </div>

          {/* Fila 4: Programación */}
          <div className="p-4 rounded-2xl bg-brand-50/30 dark:bg-brand-900/10 border border-brand-100 dark:border-brand-900/30">
            <h4 className="text-xs font-bold uppercase tracking-widest text-brand-700 dark:text-brand-400 mb-4 flex items-center gap-2">
              <Calendar size={14} /> Programación de Visualización
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Fecha de Inicio"
                type="datetime-local"
                value={bannerActual.fecha_inicio ? bannerActual.fecha_inicio.slice(0, 16) : ''}
                onChange={(e) => setBannerActual({...bannerActual, fecha_inicio: e.target.value})}
              />
              <Input
                label="Fecha de Expiración"
                type="datetime-local"
                value={bannerActual.fecha_fin ? bannerActual.fecha_fin.slice(0, 16) : ''}
                onChange={(e) => setBannerActual({...bannerActual, fecha_fin: e.target.value})}
              />
            </div>

            <div className="flex flex-wrap gap-6 mt-4 pt-4 border-t border-brand-100 dark:border-brand-900/30">
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    checked={bannerActual.mostrar_countdown ?? false}
                    onChange={(e) => setBannerActual({...bannerActual, mostrar_countdown: e.target.checked})}
                    className="w-5 h-5 rounded border-slate-300 text-brand-600 focus:ring-brand-500 transition-all"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Mostrar Contador</span>
                  <span className="text-[10px] text-slate-500 group-hover:text-brand-600 transition-colors">Reloj de cuenta regresiva</span>
                </div>
              </label>
              
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    checked={bannerActual.requiere_confirmacion ?? false}
                    onChange={(e) => setBannerActual({...bannerActual, requiere_confirmacion: e.target.checked})}
                    className="w-5 h-5 rounded border-slate-300 text-brand-600 focus:ring-brand-500 transition-all"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Requiere Acción</span>
                  <span className="text-[10px] text-slate-500 group-hover:text-brand-600 transition-colors">Botón de confirmación obligatorio</span>
                </div>
              </label>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end items-center gap-3 mt-8 pt-5 border-t border-slate-100 dark:border-slate-800">
          <button 
            type="button"
            onClick={() => setModal(false)}
            className="px-6 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 transition-colors"
          >
            Cancelar
          </button>
          <Button onClick={handleGuardar} disabled={guardando} className="px-8 shadow-lg shadow-brand-500/20">
            {guardando ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Procesando...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Save size={18} />
                {editando ? 'Actualizar Banner' : 'Publicar Banner'}
              </div>
            )}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default BannersPage;
