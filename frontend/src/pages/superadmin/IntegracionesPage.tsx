import React, { useState, useEffect } from 'react';
import { 
  Zap, Plus, Edit, Trash2, ToggleLeft, ToggleRight, 
  RefreshCw, CheckCircle, XCircle, Clock, AlertTriangle,
  Link, Settings, Database, ExternalLink
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';
import apiClient from '../../services/apiClient';

interface Integracion {
  id: string;
  nombre: string;
  tipo: string;
  url_base: string;
  api_key?: string;
  activo: boolean;
  ultima_sincronizacion?: string;
  estado_conexion: string;
  configuracion?: Record<string, any>;
  empresa: string;
}

const IntegracionesPage: React.FC = () => {
  const [integraciones, setIntegraciones] = useState<Integracion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modal, setModal] = useState(false);
  const [integracionActual, setIntegracionActual] = useState<Partial<Integracion>>({});
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [probando, setProbando] = useState<string | null>(null);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const data = await serviciosExtendidos.integraciones.listarIntegraciones();
      setIntegraciones(data);
    } catch (error) {
      console.error('Error cargando integraciones:', error);
    } finally {
      setCargando(false);
    }
  };

  const handleNueva = () => {
    setIntegracionActual({
      nombre: '',
      tipo: 'erp',
      url_base: '',
      api_key: '',
      activo: false,
      configuracion: {},
    });
    setEditando(false);
    setModal(true);
  };

  const handleEditar = (integracion: Integracion) => {
    setIntegracionActual(integracion);
    setEditando(true);
    setModal(true);
  };

  const handleGuardar = async () => {
    try {
      setGuardando(true);
      if (editando && integracionActual.id) {
        await serviciosExtendidos.integraciones.actualizarIntegracion(
          integracionActual.id, 
          integracionActual
        );
      } else {
        await serviciosExtendidos.integraciones.crearIntegracion(integracionActual);
      }
      setModal(false);
      cargarDatos();
    } catch (error) {
      console.error('Error guardando integración:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta integración?')) return;
    
    try {
      await apiClient.delete(`/api/rrhh/integraciones/${id}/`);
      cargarDatos();
    } catch (error) {
      console.error('Error eliminando integración:', error);
    }
  };

  const handleToggleEstado = async (integracion: Integracion) => {
    try {
      await serviciosExtendidos.integraciones.toggleEstado(integracion.id);
      cargarDatos();
    } catch (error) {
      console.error('Error actualizando estado:', error);
    }
  };

  const handleProbarConexion = async (id: string) => {
    try {
      setProbando(id);
      const resultado = await serviciosExtendidos.integraciones.probarConexion(id);
      alert(resultado.success ? 'Conexión exitosa' : `Error: ${resultado.mensaje}`);
      cargarDatos();
    } catch (error) {
      console.error('Error probando conexión:', error);
      alert('Error probando conexión');
    } finally {
      setProbando(null);
    }
  };

  const handleSincronizar = async (id: string) => {
    try {
      await apiClient.post(`/api/rrhh/integraciones/${id}/sincronizar/`);
      alert('Sincronización iniciada');
      cargarDatos();
    } catch (error) {
      console.error('Error sincronizando:', error);
      alert('Error iniciando sincronización');
    }
  };

  const getIconoTipo = (tipo: string) => {
    const iconos: Record<string, React.ReactNode> = {
      'erp': <Database className="text-blue-500" size={20} />,
      'crm': <Link className="text-green-500" size={20} />,
      'nomina': <Settings className="text-purple-500" size={20} />,
      'biometrico': <Zap className="text-orange-500" size={20} />,
      'otro': <ExternalLink className="text-slate-500" size={20} />,
    };
    return iconos[tipo] || iconos['otro'];
  };

  const getColorEstado = (estado: string) => {
    const colores: Record<string, string> = {
      'conectado': 'bg-green-100 text-green-700',
      'desconectado': 'bg-red-100 text-red-700',
      'error': 'bg-yellow-100 text-yellow-700',
      'pendiente': 'bg-slate-100 text-slate-700',
    };
    return colores[estado] || colores['pendiente'];
  };

  const tiposIntegracion = [
    { codigo: 'erp', nombre: 'ERP' },
    { codigo: 'crm', nombre: 'CRM' },
    { codigo: 'nomina', nombre: 'Sistema de Nómina' },
    { codigo: 'biometrico', nombre: 'Sistema Biométrico' },
    { codigo: 'otro', nombre: 'Otro' },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap size={32} className="text-brand-600" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Integraciones API</h2>
            <p className="text-slate-500 dark:text-slate-400">Gestión de conexiones con sistemas externos</p>
          </div>
        </div>
        <Button onClick={handleNueva}>
          <Plus size={16} className="mr-1" /> Nueva Integración
        </Button>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-brand-100 flex items-center justify-center">
              <Zap size={24} className="text-brand-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{integraciones.length}</p>
              <p className="text-sm text-slate-500">Total</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle size={24} className="text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {integraciones.filter(i => i.estado_conexion === 'conectado').length}
              </p>
              <p className="text-sm text-slate-500">Conectadas</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <ToggleRight size={24} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {integraciones.filter(i => i.activo).length}
              </p>
              <p className="text-sm text-slate-500">Activas</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
              <XCircle size={24} className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {integraciones.filter(i => i.estado_conexion === 'error').length}
              </p>
              <p className="text-sm text-slate-500">Con Errores</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Lista de Integraciones */}
      <Card title="Integraciones Configuradas">
        {cargando ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          </div>
        ) : integraciones.length === 0 ? (
          <div className="text-center py-12">
            <Zap size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No hay integraciones configuradas</p>
            <Button onClick={handleNueva} className="mt-4">
              <Plus size={16} className="mr-1" /> Crear Primera Integración
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {integraciones.map((integracion) => (
              <div
                key={integracion.id}
                className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                      {getIconoTipo(integracion.tipo)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          {integracion.nombre}
                        </h4>
                        <span className={`px-2 py-0.5 rounded text-xs ${getColorEstado(integracion.estado_conexion)}`}>
                          {integracion.estado_conexion}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{integracion.url_base}</p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                        <span className="capitalize">{integracion.tipo}</span>
                        {integracion.ultima_sincronizacion && (
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            Última sync: {new Date(integracion.ultima_sincronizacion).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleEstado(integracion)}
                      className={`p-2 rounded-lg transition-colors ${
                        integracion.activo
                          ? 'bg-green-100 text-green-600 hover:bg-green-200'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                      title={integracion.activo ? 'Desactivar' : 'Activar'}
                    >
                      {integracion.activo ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                    </button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleProbarConexion(integracion.id)}
                      disabled={probando === integracion.id}
                    >
                      {probando === integracion.id ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : (
                        <>
                          <CheckCircle size={14} className="mr-1" /> Probar
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSincronizar(integracion.id)}
                      disabled={!integracion.activo}
                    >
                      <RefreshCw size={14} className="mr-1" /> Sync
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleEditar(integracion)}>
                      <Edit size={14} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleEliminar(integracion.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Modal Integración */}
      <Modal
        isOpen={modal}
        onClose={() => setModal(false)}
        title={editando ? 'Editar Integración' : 'Nueva Integración'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nombre
            </label>
            <input
              type="text"
              value={integracionActual.nombre || ''}
              onChange={(e) => setIntegracionActual({...integracionActual, nombre: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="Ej: SAP Business One"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tipo
            </label>
            <select
              value={integracionActual.tipo || 'erp'}
              onChange={(e) => setIntegracionActual({...integracionActual, tipo: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
            >
              {tiposIntegracion.map((tipo) => (
                <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              URL Base
            </label>
            <input
              type="url"
              value={integracionActual.url_base || ''}
              onChange={(e) => setIntegracionActual({...integracionActual, url_base: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="https://api.ejemplo.com/v1"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              API Key
            </label>
            <input
              type="password"
              value={integracionActual.api_key || ''}
              onChange={(e) => setIntegracionActual({...integracionActual, api_key: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="••••••••••••"
            />
          </div>
          
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="text-yellow-600 flex-shrink-0" size={20} />
              <p className="text-sm text-yellow-700 dark:text-yellow-400">
                Asegúrate de probar la conexión antes de activar la integración en producción.
              </p>
            </div>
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

export default IntegracionesPage;
