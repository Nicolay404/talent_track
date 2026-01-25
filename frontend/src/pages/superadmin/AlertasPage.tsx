import React, { useState, useEffect } from 'react';
import { 
  Bell, AlertTriangle, CheckCircle, Clock, Filter, 
  Eye, Shield, Server, LogIn, XCircle, RefreshCw, Trash2
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';
import { toast } from 'react-toastify';

interface Alerta {
  id: string;
  tipo: string;
  titulo: string;
  descripcion: string;
  estado: string;
  prioridad: string;
  ip: string;
  creado_el: string;
  notas_resolucion?: string;
}

const AlertasPage: React.FC = () => {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [resumen, setResumen] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<string>('todas');
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');
  const [alertaSeleccionada, setAlertaSeleccionada] = useState<Alerta | null>(null);
  const [modalResolver, setModalResolver] = useState(false);
  const [notasResolucion, setNotasResolucion] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, [filtroEstado, filtroTipo]);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const filtros: any = {};
      if (filtroEstado !== 'todas') filtros.estado = filtroEstado;
      if (filtroTipo !== 'todos') filtros.tipo = filtroTipo;
      
      const [alertasData, resumenData] = await Promise.all([
        serviciosExtendidos.alertas.listarAlertas(filtros),
        serviciosExtendidos.alertas.obtenerResumenAlertas(),
      ]);
      setAlertas(alertasData);
      setResumen(resumenData);
    } catch (error) {
      console.error('Error cargando alertas:', error);
    } finally {
      setCargando(false);
    }
  };

  const handleResolver = async () => {
    if (!alertaSeleccionada) return;
    
    try {
      setGuardando(true);
      await serviciosExtendidos.alertas.resolverAlerta(alertaSeleccionada.id, notasResolucion);
      toast.success('Alerta resuelta correctamente');
      setModalResolver(false);
      setNotasResolucion('');
      setAlertaSeleccionada(null);
      cargarDatos();
    } catch (error) {
      console.error('Error resolviendo alerta:', error);
      toast.error('Error al resolver la alerta');
    } finally {
      setGuardando(false);
    }
  };

  const handleLimpiarAlertas = async () => {
    if (!window.confirm('¿Estás seguro de que quieres marcar TODAS las alertas actuales como resueltas?')) {
      return;
    }

    try {
      setGuardando(true);
      const resultado = await serviciosExtendidos.alertas.limpiarAlertas();
      toast.success(`${resultado.count} alertas han sido resueltas`);
      cargarDatos();
    } catch (error) {
      console.error('Error limpiando alertas:', error);
      toast.error('Error al limpiar las alertas');
    } finally {
      setGuardando(false);
    }
  };

  const getIconoPorTipo = (tipo: string) => {
    const iconos: Record<string, React.ReactNode> = {
      'login_fallido': <LogIn className="text-orange-500" size={20} />,
      'multiples_intentos': <AlertTriangle className="text-red-500" size={20} />,
      'acceso_no_autorizado': <Shield className="text-red-600" size={20} />,
      'integracion_caida': <Server className="text-yellow-500" size={20} />,
      'error_sistema': <XCircle className="text-red-500" size={20} />,
      'seguridad': <Shield className="text-purple-500" size={20} />,
      'rendimiento': <Clock className="text-blue-500" size={20} />,
    };
    return iconos[tipo] || <Bell className="text-slate-500" size={20} />;
  };

  const getColorPrioridad = (prioridad: string) => {
    const colores: Record<string, string> = {
      'alta': 'bg-red-100 text-red-700 border-red-200',
      'media': 'bg-yellow-100 text-yellow-700 border-yellow-200',
      'baja': 'bg-green-100 text-green-700 border-green-200',
    };
    return colores[prioridad] || 'bg-slate-100 text-slate-700';
  };

  const getColorEstado = (estado: string) => {
    const colores: Record<string, string> = {
      'nueva': 'bg-blue-100 text-blue-700',
      'vista': 'bg-purple-100 text-purple-700',
      'en_proceso': 'bg-yellow-100 text-yellow-700',
      'resuelta': 'bg-green-100 text-green-700',
      'ignorada': 'bg-slate-100 text-slate-500',
    };
    return colores[estado] || 'bg-slate-100 text-slate-700';
  };

  const tiposAlerta = [
    { codigo: 'login_fallido', nombre: 'Login Fallido' },
    { codigo: 'multiples_intentos', nombre: 'Múltiples Intentos' },
    { codigo: 'acceso_no_autorizado', nombre: 'Acceso No Autorizado' },
    { codigo: 'integracion_caida', nombre: 'Integración Caída' },
    { codigo: 'error_sistema', nombre: 'Error Sistema' },
    { codigo: 'seguridad', nombre: 'Seguridad' },
    { codigo: 'rendimiento', nombre: 'Rendimiento' },
  ];

  const estadosAlerta = ['nueva', 'vista', 'en_proceso', 'resuelta', 'ignorada'];

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertTriangle size={32} className="text-red-500" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Alertas Críticas</h2>
            <p className="text-slate-500 dark:text-slate-400">Monitoreo de alertas de seguridad y sistema</p>
          </div>
        </div>
        <div className="flex gap-2">
          {alertas.length > 0 && (
            <Button onClick={handleLimpiarAlertas} variant="outline" className="text-red-600 border-red-200 hover:bg-red-50">
              <Trash2 size={16} className="mr-1" /> Limpiar Todo
            </Button>
          )}
          <Button onClick={cargarDatos} variant="outline">
            <RefreshCw size={16} className="mr-1" /> Actualizar
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      {resumen && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <Bell size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{resumen.total}</p>
                <p className="text-sm text-slate-500">Total Alertas</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                <AlertTriangle size={24} className="text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{resumen.nuevas}</p>
                <p className="text-sm text-slate-500">Nuevas</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                <Clock size={24} className="text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{resumen.en_proceso}</p>
                <p className="text-sm text-slate-500">En Proceso</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{resumen.resueltas_hoy}</p>
                <p className="text-sm text-slate-500">Resueltas Hoy</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Filtros */}
      <Card>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-slate-400" />
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
            >
              <option value="todas">Todos los estados</option>
              {estadosAlerta.map(estado => (
                <option key={estado} value={estado}>{estado.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
            >
              <option value="todos">Todos los tipos</option>
              {tiposAlerta.map(tipo => (
                <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Lista de Alertas */}
      <Card title="Alertas Recientes">
        {cargando ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          </div>
        ) : alertas.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle size={48} className="mx-auto text-green-300 mb-4" />
            <p className="text-slate-500">No hay alertas que mostrar</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alertas.map((alerta) => (
              <div
                key={alerta.id}
                className={`p-4 rounded-lg border-l-4 ${getColorPrioridad(alerta.prioridad)} bg-white dark:bg-slate-800 hover:shadow-md transition-shadow`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    {getIconoPorTipo(alerta.tipo)}
                    <div>
                      <h4 className="font-semibold text-slate-900 dark:text-white">{alerta.titulo}</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{alerta.descripcion}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className={`px-2 py-0.5 rounded text-xs ${getColorEstado(alerta.estado)}`}>
                          {alerta.estado.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-slate-500">
                          IP: {alerta.ip || 'N/A'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {new Date(alerta.creado_el).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {alerta.estado !== 'resuelta' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAlertaSeleccionada(alerta);
                        setModalResolver(true);
                      }}
                    >
                      <CheckCircle size={14} className="mr-1" /> Resolver
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Modal Resolver */}
      <Modal
        isOpen={modalResolver}
        onClose={() => setModalResolver(false)}
        title="Resolver Alerta"
      >
        <div className="space-y-4">
          {alertaSeleccionada && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <h4 className="font-semibold">{alertaSeleccionada.titulo}</h4>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {alertaSeleccionada.descripcion}
              </p>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Notas de Resolución
            </label>
            <textarea
              value={notasResolucion}
              onChange={(e) => setNotasResolucion(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              rows={4}
              placeholder="Describe las acciones tomadas para resolver esta alerta..."
            />
          </div>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalResolver(false)}>Cancelar</Button>
          <Button onClick={handleResolver} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Marcar como Resuelta'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default AlertasPage;
