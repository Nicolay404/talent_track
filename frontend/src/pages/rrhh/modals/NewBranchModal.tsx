import React, { useState, useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Circle, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Crosshair, Target, Search, AlertCircle, RefreshCcw } from 'lucide-react';
import { toast } from 'react-toastify';
import Modal from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Sucursal } from '../../../types';
import LocationMap from '../../../components/common/LocationMap';

interface NewBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Sucursal>) => Promise<void>;
  sucursal?: Sucursal | null;
  sucursalesPadre: Sucursal[];
}

interface FormValues {
  nombre: string;
  tipo: 'SEDE' | 'AREA' | 'DEPARTAMENTO';
  ubicacion: string;
  latitud: number;
  longitud: number;
  radio_permitido: number;
  estado: 'ACTIVO' | 'INACTIVO';
  sucursal_padre: string;
}

// Componente interno para manejar clics en el mapa fuera del render principal para evitar Invalid Hook Call
const MapEvents = ({ onMapClick }: { onMapClick: (latlng: L.LatLng) => void }) => {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
};

// Helper para calcular distancia entre dos puntos (Haversine)
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // Metros
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Metros
};

const NewBranchModal: React.FC<NewBranchModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  sucursal, 
  sucursalesPadre 
}) => {
  const [cargandoUbicacion, setCargandoUbicacion] = useState(false);
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const [busquedaManual, setBusquedaManual] = useState(sucursal?.ubicacion || '');
  const [errorGeo, setErrorGeo] = useState<string | null>(null);

  // Resetear búsqueda manual cuando cambia la sucursal o se abre el modal
  useEffect(() => {
    if (isOpen) {
      setBusquedaManual(sucursal?.ubicacion || '');
      setErrorGeo(null);
    }
  }, [sucursal, isOpen]);

  const defaultCenter: [number, number] = sucursal?.latitud && sucursal?.longitud 
    ? [Number(sucursal.latitud), Number(sucursal.longitud)] 
    : [19.4326, -99.1332]; // Ciudad de México por defecto

  const { register, handleSubmit, setValue, watch, control, reset } = useForm<FormValues>({
    defaultValues: {
      nombre: '',
      tipo: 'SEDE',
      ubicacion: '',
      latitud: defaultCenter[0],
      longitud: defaultCenter[1],
      radio_permitido: 50,
      estado: 'ACTIVO',
      sucursal_padre: '',
    }
  });

  const lat = watch('latitud');
  const lng = watch('longitud');
  const radio = watch('radio_permitido');
  const sucursalPadreId = watch('sucursal_padre');
  const tipo = watch('tipo');

  // Buscar datos de la sucursal padre seleccionada
  const padreSeleccionado = useMemo(() => {
    if (!sucursalPadreId) return null;
    return sucursalesPadre.find(s => s.id.toString() === sucursalPadreId);
  }, [sucursalPadreId, sucursalesPadre]);

  // Cálculo de distancia al padre para validación visual
  const distanciaAlPadre = useMemo(() => {
    if (!padreSeleccionado || !padreSeleccionado.latitud || !padreSeleccionado.longitud || !lat || !lng) return null;
    return calculateDistance(Number(lat), Number(lng), Number(padreSeleccionado.latitud), Number(padreSeleccionado.longitud));
  }, [lat, lng, padreSeleccionado]);

  const fueraDeRangoPadre = useMemo(() => {
    if (distanciaAlPadre === null || !padreSeleccionado?.radio_permitido) return false;
    return distanciaAlPadre > (Number(padreSeleccionado.radio_permitido) + 5); // 5m de margen
  }, [distanciaAlPadre, padreSeleccionado]);

  // Si se cambia el padre y la ubicación actual es la default, heredar
  useEffect(() => {
    if (isOpen && padreSeleccionado && padreSeleccionado.latitud && padreSeleccionado.longitud) {
      const isDefault = Number(lat).toFixed(4) === "19.4326" && Number(lng).toFixed(4) === "-99.1332";
      const isNew = !sucursal; // Si es una nueva sucursal
      
      // Si el tipo es DEPARTAMENTO y es una nueva sucursal, o si la ubicación es la default
      if (isDefault || (isNew && tipo === 'DEPARTAMENTO')) {
        setValue('latitud', Number(padreSeleccionado.latitud), { shouldDirty: true });
        setValue('longitud', Number(padreSeleccionado.longitud), { shouldDirty: true });
        
        // También heredar la dirección si está vacía
        const currentUbi = watch('ubicacion');
        if (!currentUbi || currentUbi.trim() === '') {
          setValue('ubicacion', padreSeleccionado.ubicacion || '', { shouldDirty: true });
        }
        
        toast.info(`Heredando ubicación de: ${padreSeleccionado.nombre}`, {
          autoClose: 2000
        });
      }
    }
  }, [sucursalPadreId, tipo, isOpen]); // Reaccionar a cambio de padre o cambio de tipo

  useEffect(() => {
    if (sucursal) {
      reset({
        nombre: sucursal.nombre,
        tipo: sucursal.tipo,
        ubicacion: sucursal.ubicacion || '',
        latitud: Number(sucursal.latitud) || defaultCenter[0],
        longitud: Number(sucursal.longitud) || defaultCenter[1],
        radio_permitido: Number(sucursal.radio_permitido) || 50,
        estado: (sucursal.estado as any) === 'ACTIVO' ? 'ACTIVO' : 'INACTIVO',
        sucursal_padre: sucursal.sucursal_padre?.toString() || '',
      });
    } else {
      reset({
        nombre: '',
        tipo: 'SEDE',
        ubicacion: '',
        latitud: 19.4326,
        longitud: -99.1332,
        radio_permitido: 50,
        estado: 'ACTIVO',
        sucursal_padre: '',
      });
    }
  }, [sucursal, reset, isOpen]);

  const buscarDireccionManual = async () => {
    if (!busquedaManual.trim()) return;
    setBuscandoDireccion(true);
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(busquedaManual)}&limit=1`);
      const data = await resp.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        setValue('latitud', parseFloat(lat), { shouldDirty: true });
        setValue('longitud', parseFloat(lon), { shouldDirty: true });
        setValue('ubicacion', data[0].display_name, { shouldDirty: true });
        setBusquedaManual(data[0].display_name);
        toast.success(`Ubicado en: ${data[0].display_name}`);
      } else {
        toast.error('No se encontró la ubicación.');
      }
    } catch (e) {
      toast.error('Error al buscar la dirección.');
    } finally {
      setBuscandoDireccion(false);
    }
  };

  const reverseGeocoding = async (lat: number, lng: number) => {
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await resp.json();
      if (data && data.display_name) {
        setValue('ubicacion', data.display_name, { shouldDirty: true });
        setBusquedaManual(data.display_name);
      }
    } catch (e) {
      console.warn('No se pudo obtener la dirección automática');
    }
  };

  const obtenerUbicacionActual = () => {
    setErrorGeo(null);
    
    if (!navigator.geolocation) {
      const msg = 'Tu navegador no soporta geolocalización.';
      setErrorGeo(msg);
      toast.error(msg);
      return;
    }

    // Verificar si el origen es seguro (HTTPS o localhost)
    if (!window.isSecureContext) {
      const msg = 'La geolocalización requiere HTTPS o usar "localhost" para funcionar.';
      setErrorGeo(msg);
      toast.warning(msg, { autoClose: 10000 });
      return;
    }

    setCargandoUbicacion(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setValue('latitud', latitude, { shouldDirty: true, shouldValidate: true });
        setValue('longitud', longitude, { shouldDirty: true, shouldValidate: true });
        
        toast.success(`Ubicación obtenida: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        setCargandoUbicacion(false);
        setErrorGeo(null);
      },
      (error) => {
        console.error('Error de geolocalización:', error);
        let mensaje = 'Error al obtener la ubicación.';
        if (error.code === 1) mensaje = 'Permiso de ubicación denegado por el usuario (Block). Usa el buscador manual abajo.';
        else if (error.code === 2) mensaje = 'La ubicación no está disponible (GPS apagado o sin señal).';
        else if (error.code === 3) mensaje = 'Tiempo de espera agotado al intentar ubicarte.';
        
        setErrorGeo(mensaje);
        toast.error(mensaje);
        setCargandoUbicacion(false);
      },
      { 
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const onSubmit = async (data: FormValues) => {
    await onSave({
      ...data,
      latitud: data.latitud ? parseFloat(Number(data.latitud).toFixed(6)) : undefined,
      longitud: data.longitud ? parseFloat(Number(data.longitud).toFixed(6)) : undefined,
      sucursal_padre: data.sucursal_padre || null,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={sucursal ? 'Editar Sucursal' : 'Nueva Sucursal'}
      size="xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Columna Izquierda: Información General */}
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre de la Sucursal *</label>
              <Input
                {...register('nombre', { required: true })}
                placeholder="Ej: Oficina Central, Planta Norte"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Tipo</label>
                <select
                  {...register('tipo')}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="SEDE">Sede/Edificio</option>
                  <option value="AREA">Área/Pabellón</option>
                  <option value="DEPARTAMENTO">Departamento</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estado</label>
                <select
                  {...register('estado')}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
                >
                  <option value="ACTIVO">Activo</option>
                  <option value="INACTIVO">Inactivo</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-end mb-1">
                <label className="block text-sm font-medium">Dirección / Referencia</label>
                <span className="text-[9px] text-brand-600 font-bold uppercase tracking-tighter animate-pulse">
                  Se actualiza con el mapa
                </span>
              </div>
              <Input
                {...register('ubicacion')}
                placeholder="Dirección física descriptiva"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Sucursal Padre</label>
              <select
                {...register('sucursal_padre')}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800"
              >
                <option value="">-- Sin Padre --</option>
                {sucursalesPadre
                  .filter(s => s.id !== sucursal?.id)
                  .map(s => (
                    <option key={s.id} value={s.id}>{s.nombre}</option>
                  ))
                }
              </select>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
              {fueraDeRangoPadre && (
                <div className="mb-4 p-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg flex items-center gap-2 text-amber-700 dark:text-amber-300">
                  <Target className="h-4 w-4 animate-pulse" />
                  <span className="text-[11px] leading-tight">
                    Fuera del rango del padre ({distanciaAlPadre?.toFixed(0)}m). 
                    Rango recomendado: {padreSeleccionado?.radio_permitido}m.
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center mb-4 gap-4">
                <label className="text-sm font-semibold flex items-center gap-2 flex-shrink-0">
                  <Target className="h-4 w-4 text-brand-600" />
                  Geofencing (Radio: {radio}m)
                </label>
                <span className="text-[10px] text-slate-500 font-mono bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 overflow-hidden text-ellipsis whitespace-nowrap">
                  {(Number(lat) || 0).toFixed(6)}, {(Number(lng) || 0).toFixed(6)}
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="500"
                step="5"
                {...register('radio_permitido', { valueAsNumber: true })}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1 uppercase font-bold">
                <span>10m</span>
                <span>250m</span>
                <span>500m</span>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Mapa Interactivo */}
          <div className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand-600" />
                  Ubicación GPS
                </label>
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm" 
                    onClick={obtenerUbicacionActual}
                    className={`text-xs flex items-center gap-1 h-7 ${!window.isSecureContext ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={cargandoUbicacion}
                  >
                    <Navigation className={`h-3 w-3 ${cargandoUbicacion ? 'animate-spin' : ''}`} />
                    Mi posición
                  </Button>

                  {padreSeleccionado && padreSeleccionado.latitud && (
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => {
                        setValue('latitud', Number(padreSeleccionado.latitud), { shouldDirty: true });
                        setValue('longitud', Number(padreSeleccionado.longitud), { shouldDirty: true });
                        if (padreSeleccionado.ubicacion) {
                          setValue('ubicacion', padreSeleccionado.ubicacion, { shouldDirty: true });
                        }
                        toast.success(`Ubicación sincronizada con: ${padreSeleccionado.nombre}`);
                        setErrorGeo(null);
                      }}
                      className="text-xs flex items-center gap-1 h-7 text-amber-600 hover:text-amber-700"
                    >
                      <Target className="h-3 w-3" />
                      Heredar padre
                    </Button>
                  )}
                </div>
              </div>

              {/* Mensajes de error informativos */}
              {errorGeo && (
                <div className={`p-2.5 rounded-lg border text-[11px] leading-tight flex items-start gap-2 ${
                  errorGeo.includes('HTTPS') 
                    ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-300' 
                    : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300'
                }`}>
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <div>
                    <span className="font-bold block mb-0.5">Aviso de Ubicación:</span>
                    {errorGeo}
                  </div>
                </div>
              )}

              {/* Buscador de respaldo por si el GPS falla (HTTP) */}
              <div className="relative group">
                <Input
                  className={`pl-9 text-xs h-9 bg-slate-100/50 border-slate-200 dark:bg-slate-800 focus:bg-white transition-all ${errorGeo ? 'ring-2 ring-brand-500/20' : ''}`}
                  placeholder="Escribe una dirección para buscar..."
                  value={busquedaManual}
                  onChange={(e) => setBusquedaManual(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      buscarDireccionManual();
                    }
                  }}
                />
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 group-focus-within:text-brand-500" />
                <button
                  type="button"
                  onClick={buscarDireccionManual}
                  disabled={buscandoDireccion}
                  className="absolute right-2 top-1.5 px-3 py-1 bg-brand-600 text-white rounded-md text-[10px] font-bold hover:bg-brand-700 disabled:opacity-50 shadow-sm transition-colors"
                >
                  {buscandoDireccion ? 'Buscando...' : 'BUSCAR'}
                </button>
              </div>
            </div>
            
            <div className="h-[450px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-inner group relative z-0">
              {/* Indicador de Auto-Sincronización */}
              <div className="absolute top-4 right-4 z-[1000] flex items-center gap-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-lg border border-slate-200 dark:border-slate-700 pointer-events-none">
                <RefreshCcw className="h-3 w-3 text-brand-500 animate-spin-slow" />
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Auto-Sync Dirección</span>
              </div>
              
              {isOpen && (
                <LocationMap
                  lat={Number(lat)}
                  lng={Number(lng)}
                  zoom={15}
                  draggable={true}
                  onPositionChange={(newLat, newLng) => {
                    setValue('latitud', newLat, { shouldDirty: true });
                    setValue('longitud', newLng, { shouldDirty: true });
                    reverseGeocoding(newLat, newLng);
                  }}
                >
                  <Circle 
                    center={[Number(lat), Number(lng)]}
                    radius={Number(radio)}
                    pathOptions={{ color: '#0ea5e9', fillColor: '#0ea5e9', fillOpacity: 0.2 }}
                  />
                  <MapEvents onMapClick={(latlng) => {
                    setValue('latitud', latlng.lat, { shouldDirty: true });
                    setValue('longitud', latlng.lng, { shouldDirty: true });
                    reverseGeocoding(latlng.lat, latlng.lng);
                  }} />
                </LocationMap>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" className="px-8 shadow-lg shadow-brand-500/20">
            {sucursal ? 'Actualizar Sucursal' : 'Crear Sucursal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewBranchModal;
