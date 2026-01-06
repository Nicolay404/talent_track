import React, { useState, useEffect } from 'react';
import { 
  Users, Monitor, LogOut, UserX, RefreshCw, 
  Clock, Globe, MapPin, Search, AlertTriangle 
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';

interface Sesion {
  id: string;
  usuario: {
    id: string;
    email: string;
    nombre_completo: string;
    rol: string;
    empresa?: string | null;
  };
  direccion_ip: string;
  agente_usuario: string;
  ubicacion?: string;
  inicio_sesion: string;
  ultima_actividad: string;
  activa: boolean;
}

const SesionesPage: React.FC = () => {
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [estadisticas, setEstadisticas] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [sesionSeleccionada, setSesionSeleccionada] = useState<Sesion | null>(null);
  const [modalDesconectar, setModalDesconectar] = useState(false);
  const [modalDesconectarTodas, setModalDesconectarTodas] = useState(false);
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    cargarDatos();
    // Actualizar cada 30 segundos
    const intervalo = setInterval(cargarDatos, 30000);
    return () => clearInterval(intervalo);
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [sesionesData, statsData] = await Promise.all([
        serviciosExtendidos.sesiones.listarSesionesActivas(),
        serviciosExtendidos.sesiones.obtenerResumenSesiones(),
      ]);
      setSesiones(sesionesData);
      setEstadisticas(statsData);
    } catch (error) {
      console.error('Error cargando sesiones:', error);
    } finally {
      setCargando(false);
    }
  };

  const handleDesconectar = async () => {
    if (!sesionSeleccionada) return;
    
    try {
      setProcesando(true);
      await serviciosExtendidos.sesiones.matarSesion(
        sesionSeleccionada.id,
        'Cierre de sesión forzado por administrador'
      );
      setModalDesconectar(false);
      setSesionSeleccionada(null);
      cargarDatos();
    } catch (error) {
      console.error('Error forzando desconexión:', error);
    } finally {
      setProcesando(false);
    }
  };

  const handleDesconectarTodas = async () => {
    try {
      setProcesando(true);
      await serviciosExtendidos.sesiones.desconectarTodas(
        'Desconexión masiva por administrador'
      );
      setModalDesconectarTodas(false);
      cargarDatos();
    } catch (error) {
      console.error('Error desconectando todas las sesiones:', error);
    } finally {
      setProcesando(false);
    }
  };

  const getTiempoActivo = (inicio: string) => {
    const inicioDate = new Date(inicio);
    const ahora = new Date();
    const diff = ahora.getTime() - inicioDate.getTime();
    
    const horas = Math.floor(diff / (1000 * 60 * 60));
    const minutos = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (horas > 0) {
      return `${horas}h ${minutos}m`;
    }
    return `${minutos}m`;
  };

  const getDispositivo = (agente: string) => {
    if (agente.includes('Mobile') || agente.includes('Android') || agente.includes('iPhone')) {
      return 'Móvil';
    } else if (agente.includes('Tablet') || agente.includes('iPad')) {
      return 'Tablet';
    }
    return 'Desktop';
  };

  const getNavegador = (agente: string) => {
    if (agente.includes('Chrome')) return 'Chrome';
    if (agente.includes('Firefox')) return 'Firefox';
    if (agente.includes('Safari')) return 'Safari';
    if (agente.includes('Edge')) return 'Edge';
    return 'Otro';
  };

  const sesionesFiltradas = sesiones.filter(sesion =>
    sesion.usuario.email.toLowerCase().includes(busqueda.toLowerCase()) ||
    sesion.usuario.nombre_completo.toLowerCase().includes(busqueda.toLowerCase()) ||
    sesion.direccion_ip.includes(busqueda)
  );

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Monitor size={32} className="text-brand-600" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sesiones Activas</h2>
            <p className="text-slate-500 dark:text-slate-400">Monitoreo y gestión de sesiones de usuarios</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={cargarDatos} variant="outline">
            <RefreshCw size={16} className="mr-1" /> Actualizar
          </Button>
          <Button variant="danger" onClick={() => setModalDesconectarTodas(true)}>
            <UserX size={16} className="mr-1" /> Desconectar Todas
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      {estadisticas && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <Users size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{estadisticas.activas}</p>
                <p className="text-sm text-slate-500">Sesiones Activas</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <Globe size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{estadisticas.ips_unicas}</p>
                <p className="text-sm text-slate-500">IPs Únicas</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                <Clock size={24} className="text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{estadisticas.tiempo_promedio || '0m'}</p>
                <p className="text-sm text-slate-500">Tiempo Promedio</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                <AlertTriangle size={24} className="text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{estadisticas.sesiones_largas}</p>
                <p className="text-sm text-slate-500">Sesiones +8h</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Búsqueda */}
      <Card>
        <div className="flex items-center gap-2">
          <Search size={20} className="text-slate-400" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por usuario, email o IP..."
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
          />
        </div>
      </Card>

      {/* Lista de Sesiones */}
      <Card title={`Sesiones Activas (${sesionesFiltradas.length})`}>
        {cargando ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          </div>
        ) : sesionesFiltradas.length === 0 ? (
          <div className="text-center py-12">
            <Users size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No hay sesiones activas</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Usuario</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Empresa</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Rol</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Dispositivo</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">IP / Ubicación</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Inicio</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Tiempo</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {sesionesFiltradas.map((sesion) => (
                  <tr key={sesion.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                          <span className="text-brand-600 font-semibold">
                            {sesion.usuario.nombre_completo.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            {sesion.usuario.nombre_completo}
                          </p>
                          <p className="text-sm text-slate-500">{sesion.usuario.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-slate-900 dark:text-white">
                        {sesion.usuario.empresa || 'Sin empresa'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded text-xs bg-brand-100 text-brand-700 capitalize">
                        {sesion.usuario.rol.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Monitor size={16} className="text-slate-400" />
                        <div>
                          <p className="text-sm">{getDispositivo(sesion.agente_usuario)}</p>
                          <p className="text-xs text-slate-500">{getNavegador(sesion.agente_usuario)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Globe size={16} className="text-slate-400" />
                        <div>
                          <p className="text-sm font-mono">{sesion.direccion_ip}</p>
                          {sesion.ubicacion && (
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <MapPin size={10} /> {sesion.ubicacion}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm">{new Date(sesion.inicio_sesion).toLocaleTimeString()}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(sesion.inicio_sesion).toLocaleDateString()}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        parseInt(getTiempoActivo(sesion.inicio_sesion)) > 8 
                          ? 'bg-orange-100 text-orange-700' 
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {getTiempoActivo(sesion.inicio_sesion)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setSesionSeleccionada(sesion);
                          setModalDesconectar(true);
                        }}
                      >
                        <LogOut size={14} className="mr-1" /> Cerrar Sesión
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal Confirmar Desconexión Individual */}
      <Modal
        isOpen={modalDesconectar}
        onClose={() => setModalDesconectar(false)}
        title="Confirmar Desconexión"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-red-500 flex-shrink-0" size={24} />
              <div>
                <p className="font-medium text-red-700 dark:text-red-400">
                  ¿Estás seguro de desconectar esta sesión?
                </p>
                <p className="text-sm text-red-600 dark:text-red-500 mt-1">
                  El usuario será desconectado inmediatamente y perderá cualquier trabajo no guardado.
                </p>
              </div>
            </div>
          </div>
          
          {sesionSeleccionada && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <p className="font-medium">{sesionSeleccionada.usuario.nombre_completo}</p>
              <p className="text-sm text-slate-500">{sesionSeleccionada.usuario.email}</p>
              <p className="text-sm text-slate-500 mt-1">IP: {sesionSeleccionada.direccion_ip}</p>
            </div>
          )}
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalDesconectar(false)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDesconectar} disabled={procesando}>
            {procesando ? 'Procesando...' : 'Desconectar'}
          </Button>
        </div>
      </Modal>

      {/* Modal Desconectar Todas */}
      <Modal
        isOpen={modalDesconectarTodas}
        onClose={() => setModalDesconectarTodas(false)}
        title="Desconectar Todas las Sesiones"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-red-500 flex-shrink-0" size={24} />
              <div>
                <p className="font-medium text-red-700 dark:text-red-400">
                  ¡Advertencia! Esta acción afectará a todos los usuarios.
                </p>
                <p className="text-sm text-red-600 dark:text-red-500 mt-1">
                  Todas las sesiones activas serán cerradas inmediatamente. 
                  Los usuarios tendrán que volver a iniciar sesión.
                </p>
              </div>
            </div>
          </div>
          
          <p className="text-center text-lg font-semibold">
            Se desconectarán <span className="text-red-600">{sesiones.length}</span> sesiones activas
          </p>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalDesconectarTodas(false)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDesconectarTodas} disabled={procesando}>
            {procesando ? 'Procesando...' : 'Desconectar Todas'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default SesionesPage;
