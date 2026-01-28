import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';

/**
 * LocationMap Component
 * A reusable Leaflet map component that reacts to prop changes for navigation.
 */

// Fix para los iconos por defecto de Leaflet en entornos build (Vite/Webpack)
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

interface LocationMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  draggable?: boolean;
  onPositionChange?: (lat: number, lng: number) => void;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Componente interno MapUpdater:
 * React-Leaflet's MapContainer no reacciona a cambios en las props 'center' o 'zoom'
 * después de montarse. Este componente usa el hook useMap para mover la cámara dinámicamente.
 */
const MapUpdater: React.FC<{ center: [number, number]; zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  
  useEffect(() => {
    // Validar que las coordenadas sean números válidos antes de mover la cámara
    if (typeof center[0] === 'number' && typeof center[1] === 'number' && !isNaN(center[0]) && !isNaN(center[1])) {
      map.flyTo(center, zoom, {
        animate: true,
        duration: 1.5 // segundos
      });
    }
  }, [center[0], center[1], zoom, map]);

  return null;
};

const LocationMap: React.FC<LocationMapProps> = ({
  lat,
  lng,
  zoom = 15,
  draggable = false,
  onPositionChange,
  className = "h-[340px] w-full",
  children
}) => {
  // Estado interno para manejar la posición local del marcador
  const [position, setPosition] = useState<[number, number]>([lat, lng]);

  // 1. Efecto para sincronizar el estado interno cuando cambian las props del padre
  // Esto resuelve el bug donde el marcador no se movía al recibir nuevas coordenadas.
  useEffect(() => {
    if (!isNaN(lat) && !isNaN(lng)) {
      setPosition([lat, lng]);
    }
  }, [lat, lng]);

  // Manejador del arrastre del marcador
  const markerEvents = useMemo(() => ({
    dragend(e: any) {
      const marker = e.target;
      if (marker) {
        const { lat: newLat, lng: newLng } = marker.getLatLng();
        setPosition([newLat, newLng]);
        if (onPositionChange) {
          onPositionChange(newLat, newLng);
        }
      }
    },
  }), [onPositionChange]);

  return (
    <div className={`${className} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-inner group relative z-0`}>
      <MapContainer
        center={[lat, lng]}
        zoom={zoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        
        {/* Componente que escucha cambios en el estado y mueve la cámara */}
        <MapUpdater center={position} zoom={zoom} />

        <Marker
          position={position}
          draggable={draggable}
          eventHandlers={draggable ? markerEvents : undefined}
        />

        {children}
      </MapContainer>
      
      <div className="absolute bottom-2 right-2 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-2 py-1 rounded text-[10px] text-slate-500 z-[1000] border border-white/20">
        {draggable ? 'Arrastra el pin para ajustar' : 'Ubicación registrada'}
      </div>
    </div>
  );
};

export default LocationMap;
