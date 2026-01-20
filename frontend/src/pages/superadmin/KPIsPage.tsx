import React, { useState, useEffect } from 'react';
import { 
  BarChart3, Plus, Edit, Trash2, Target, 
  TrendingUp, TrendingDown, Users, Calendar,
  Activity, Award, Search, Filter
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';
import { employeeService } from '../../services/employee.service';
import apiClient from '../../services/apiClient';
import kpiService from '../../services/kpi.service';
import { Employee } from '../../types';

interface DefinicionKPI {
  id: string;
  nombre: string;
  descripcion: string;
  unidad_medida: string;
  meta_por_defecto: number;
  frecuencia: string;
  empresa: string | null;
}

interface KPIEmpleado {
  id: string;
  definicion_kpi: DefinicionKPI;
  empleado: {
    id: string;
    nombre_completo: string;
    cargo?: string;
  };
  periodo_inicio: string;
  periodo_fin: string;
  valor_actual: number;
  progreso: number;
  estado: string;
}

const EmptyState: React.FC = () => (
  <div className="text-center py-12">
    <Target size={48} className="mx-auto text-slate-300 mb-4" />
    <p className="text-slate-500">No hay definiciones de KPI configuradas</p>
  </div>
);

const KPIsPage: React.FC = () => {
  const [tab, setTab] = useState<'definiciones' | 'asignaciones'>('definiciones');
  const [definiciones, setDefiniciones] = useState<DefinicionKPI[]>([]);
  const [kpisEmpleados, setKpisEmpleados] = useState<KPIEmpleado[]>([]);
  const [empleados, setEmpleados] = useState<Employee[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modalDefinicion, setModalDefinicion] = useState(false);
  const [modalAsignacion, setModalAsignacion] = useState(false);
  const [definicionActual, setDefinicionActual] = useState<Partial<DefinicionKPI>>({});
  const [asignacionActual, setAsignacionActual] = useState<any>({});
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [defsData, kpisData, empsData] = await Promise.all([
        kpiService.getAllDefinitions(),
        serviciosExtendidos.kpis.listarKPIsEmpleado(),
        employeeService.getAll()
      ]);
      
      // ✅ CORRECCIÓN: Manejo de respuesta paginada o array directo
      if (defsData && (defsData as any).results) {
        setDefiniciones((defsData as any).results);
      } else if (Array.isArray(defsData)) {
        setDefiniciones(defsData);
      } else {
        setDefiniciones([]);
      }
      
      setKpisEmpleados(kpisData || []);
      setEmpleados(empsData || []);
    } catch (error) {
      console.error('Error cargando KPIs:', error);
      setDefiniciones([]);
      setKpisEmpleados([]);
    } finally {
      setCargando(false);
    }
  };

  // Handlers para Definiciones
  const handleNuevaDefinicion = () => {
    setDefinicionActual({
      nombre: '',
      descripcion: '',
      unidad_medida: '%',
      meta_por_defecto: 95,
      frecuencia: 'MENSUAL'
    });
    setEditando(false);
    setModalDefinicion(true);
  };

  const handleEditarDefinicion = (def: DefinicionKPI) => {
    setDefinicionActual(def);
    setEditando(true);
    setModalDefinicion(true);
  };

  const handleGuardarDefinicion = async () => {
    try {
      setGuardando(true);
      const nombre = (definicionActual.nombre || '').trim();
      if (!nombre) {
        setGuardando(false);
        return;
      }

      const codigoBase = (definicionActual.codigo || nombre)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      const payload: any = {
        nombre,
        descripcion: definicionActual.descripcion || '',
        unidad_medida: definicionActual.unidad || '%',
        meta_por_defecto: definicionActual.meta_default ?? 0,
        frecuencia: (definicionActual.frecuencia || 'MENSUAL').toUpperCase(),
        empresa: (window as any).empresaId || "1", // Idealmente del context
      };

      if (editando && definicionActual.id) {
        // Implementar update si es necesario en kpiService
        await apiClient.put(`/api/hr/definiciones-kpi/${definicionActual.id}/`, payload);
      } else {
        await kpiService.createDefinition(payload);
      }
      setModalDefinicion(false);
      cargarDatos();
    } catch (error) {
      console.error('Error guardando definición:', error);
    } finally {
      setGuardando(false);
    }
  };
  const handleAsignarKPI = async () => {
    try {
      const { empleado_id, definicion_kpi, periodo_inicio } = asignacionActual;
      if (!empleado_id || !definicion_kpi) {
        alert("Por favor selecciona empleado y KPI");
        return;
      }

      setGuardando(true);
      const payload = {
        empleado: empleado_id,
        definicion: definicion_kpi,
        periodo: periodo_inicio ? periodo_inicio.substring(0, 7) : new Date().toISOString().substring(0, 7), // Formato YYYY-MM
        valor_actual: 0
      };

      await apiClient.post('/api/hr/resultados-kpi/', payload);
      setModalAsignacion(false);
      cargarDatos();
    } catch (error) {
      console.error('Error asignando KPI:', error);
      alert("Error al asignar el KPI");
    } finally {
      setGuardando(false);
    }
  };
  const handleEliminarDefinicion = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta definición de KPI?')) return;
    
    try {
      await apiClient.delete(`/api/rrhh/definiciones-kpi/${id}/`);
      cargarDatos();
    } catch (error) {
      console.error('Error eliminando definición:', error);
    }
  };

  // Handlers para Asignaciones
  const handleNuevaAsignacion = () => {
    setAsignacionActual({
      definicion_kpi: '',
      empleado_id: '',
      periodo_inicio: '',
      periodo_fin: '',
      valor_actual: 0,
    });
    setEditando(false);
    setModalAsignacion(true);
  };

  const handleActualizarProgreso = async (id: string, valor: number) => {
    try {
      await serviciosExtendidos.kpis.actualizarValorKPI(id, valor);
      cargarDatos();
    } catch (error) {
      console.error('Error actualizando progreso:', error);
    }
  };

  const getColorEstado = (estado: string) => {
    const colores: Record<string, string> = {
      'en_progreso': 'bg-blue-100 text-blue-700',
      'cumplido': 'bg-green-100 text-green-700',
      'superado': 'bg-emerald-100 text-emerald-700',
      'no_cumplido': 'bg-red-100 text-red-700',
      'pendiente': 'bg-slate-100 text-slate-700',
    };
    return colores[estado] || colores['pendiente'];
  };

  const getColorProgreso = (progreso: number, meta: number) => {
    const porcentaje = (progreso / meta) * 100;
    if (porcentaje >= 100) return 'bg-green-500';
    if (porcentaje >= 75) return 'bg-blue-500';
    if (porcentaje >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const tiposKPI = [
    { codigo: 'numerico', nombre: 'Numérico' },
    { codigo: 'porcentaje', nombre: 'Porcentaje' },
    { codigo: 'moneda', nombre: 'Moneda' },
    { codigo: 'tiempo', nombre: 'Tiempo' },
    { codigo: 'calificacion', nombre: 'Calificación' },
  ];

  const frecuencias = [
    { codigo: 'diario', nombre: 'Diario' },
    { codigo: 'semanal', nombre: 'Semanal' },
    { codigo: 'mensual', nombre: 'Mensual' },
    { codigo: 'trimestral', nombre: 'Trimestral' },
    { codigo: 'anual', nombre: 'Anual' },
  ];

  const kpisFiltrados = kpisEmpleados.filter(kpi =>
    (filtroEstado === 'todos' || kpi.estado === filtroEstado) &&
    (busqueda === '' || 
      kpi.empleado.nombre_completo.toLowerCase().includes(busqueda.toLowerCase()) ||
      kpi.definicion_kpi.nombre.toLowerCase().includes(busqueda.toLowerCase()))
  );

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BarChart3 size={32} className="text-brand-600" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">KPIs del Equipo</h2>
            <p className="text-slate-500 dark:text-slate-400">Definición y seguimiento de KPIs para la empresa actual</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setTab('definiciones')}
          className={`px-4 py-2 font-medium transition-colors ${
            tab === 'definiciones'
              ? 'text-brand-600 border-b-2 border-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Target size={16} className="inline mr-2" />
          Definiciones KPI ({definiciones.length})
        </button>
        <button
          onClick={() => setTab('asignaciones')}
          className={`px-4 py-2 font-medium transition-colors ${
            tab === 'asignaciones'
              ? 'text-brand-600 border-b-2 border-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Users size={16} className="inline mr-2" />
          KPIs por Empleado ({kpisEmpleados.length})
        </button>
      </div>

      {/* Tab: Definiciones */}
      {tab === 'definiciones' && (
        <>
          <div className="flex justify-end">
            <Button onClick={handleNuevaDefinicion}>
              <Plus size={16} className="mr-1" /> Nueva Definición
            </Button>
          </div>

          <Card className="mt-4" title={`Definiciones de KPI (${definiciones.length})`}>
            {cargando ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Nombre</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Meta por Defecto</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Frecuencia</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Unidad</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Estado</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {Array.isArray(definiciones) && definiciones.length > 0 ? (
                      definiciones.map((def) => (
                        <tr key={def.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900 dark:text-white">{def.nombre}</div>
                            {def.descripcion && (
                              <p className="text-sm text-slate-500">{def.descripcion}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {def.meta_por_defecto ?? '-'} {def.unidad_medida || ''}
                          </td>
                          <td className="px-4 py-3 text-sm capitalize">{def.frecuencia}</td>
                          <td className="px-4 py-3 text-sm">{def.unidad_medida || '-'}</td>
                          <td className="px-4 py-3 text-center">
                            <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-700">
                              Activo
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button size="sm" variant="ghost" onClick={() => handleEditarDefinicion(def)}>
                                <Edit size={14} />
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => handleEliminarDefinicion(def.id)}>
                                <Trash2 size={14} className="text-red-500" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6}>
                          <EmptyState />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Tab: Asignaciones */}
      {tab === 'asignaciones' && (
        <>
          <Card>
            <div className="flex flex-wrap gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2">
                  <Search size={16} className="text-slate-400" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por empleado o KPI..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-slate-400" />
                <select
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                >
                  <option value="todos">Todos los estados</option>
                  <option value="en_progreso">En Progreso</option>
                  <option value="cumplido">Cumplido</option>
                  <option value="superado">Superado</option>
                  <option value="no_cumplido">No Cumplido</option>
                </select>
              </div>
              <Button onClick={handleNuevaAsignacion}>
                <Plus size={16} className="mr-1" /> Asignar KPI
              </Button>
            </div>
          </Card>

          <Card title={`KPIs Asignados (${kpisFiltrados.length})`}>
            {cargando ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
              </div>
            ) : kpisFiltrados.length === 0 ? (
              <div className="text-center py-12">
                <Users size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500">No hay KPIs asignados</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Empleado</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">KPI</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Período</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Progreso</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Estado</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {kpisFiltrados.map((kpi) => (
                      <tr key={kpi.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                              <span className="text-brand-600 font-semibold">
                                {kpi.empleado.nombre_completo.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium">{kpi.empleado.nombre_completo}</p>
                              <p className="text-sm text-slate-500">{kpi.empleado.cargo || '-'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium">{kpi.definicion_kpi.nombre}</p>
                            <p className="text-sm text-slate-500">{kpi.definicion_kpi.unidad_medida}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm">
                            <p>{new Date(kpi.periodo_inicio).toLocaleDateString()}</p>
                            <p className="text-slate-500">a {new Date(kpi.periodo_fin).toLocaleDateString()}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-sm">
                              <span>{kpi.valor_actual}</span>
                              <span className="text-slate-500">/ {kpi.definicion_kpi.meta_optima}</span>
                            </div>
                            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all ${getColorProgreso(kpi.valor_actual, kpi.definicion_kpi.meta_optima)}`}
                                style={{ width: `${Math.min(kpi.progreso, 100)}%` }}
                              />
                            </div>
                            <p className="text-xs text-slate-500 text-right">{kpi.progreso}%</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-1 rounded text-xs ${getColorEstado(kpi.estado)}`}>
                            {kpi.estado.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {kpi.estado === 'en_progreso' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const nuevoValor = prompt('Nuevo valor:', String(kpi.valor_actual));
                                  if (nuevoValor !== null) {
                                    handleActualizarProgreso(kpi.id, parseFloat(nuevoValor));
                                  }
                                }}
                              >
                                <TrendingUp size={14} className="mr-1" /> Actualizar
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Modal Definición KPI */}
      <Modal
        isOpen={modalDefinicion}
        onClose={() => setModalDefinicion(false)}
        title={editando ? 'Editar Definición KPI' : 'Nueva Definición KPI'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nombre
              </label>
              <input
                type="text"
                value={definicionActual.nombre || ''}
                onChange={(e) => setDefinicionActual({...definicionActual, nombre: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="Ej: Ventas Mensuales"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Descripción
              </label>
              <textarea
                value={definicionActual.descripcion || ''}
                onChange={(e) => setDefinicionActual({...definicionActual, descripcion: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                rows={2}
                placeholder="Descripción del indicador..."
              />
            </div>
				
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Unidad de Medida
              </label>
              <select
                value={definicionActual.unidad_medida || ''}
                onChange={(e) => setDefinicionActual({...definicionActual, unidad_medida: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              >
                <option value="">Seleccionar...</option>
                <option value="%">Porcentaje (%)</option>
                <option value="HORAS">Horas</option>
                <option value="PUNTOS">Puntos</option>
                <option value="NUMERO">Número / Unidades</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Frecuencia
              </label>
              <select
                value={definicionActual.frecuencia || 'MENSUAL'}
                onChange={(e) => setDefinicionActual({...definicionActual, frecuencia: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              >
                <option value="MENSUAL">Mensual</option>
                <option value="TRIMESTRAL">Trimestral</option>
              </select>
            </div>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <h4 className="font-medium mb-3">Meta por Defecto</h4>
            <div className="grid grid-cols-3 gap-4 items-end">
              <div className="col-span-2">
                <label className="block text-sm text-slate-500 mb-1">Valor objetivo</label>
                <input
                  type="number"
                  value={definicionActual.meta_por_defecto ?? ''}
                  onChange={(e) => setDefinicionActual({
                    ...definicionActual,
                    meta_por_defecto: e.target.value === '' ? 0 : parseFloat(e.target.value),
                  })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white dark:bg-slate-900"
                  placeholder="Ej: 95"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-500 mb-1">Unidad</label>
                <div className="px-3 py-2 rounded-lg border border-slate-300 bg-slate-100 dark:bg-slate-900 text-sm">
                  {definicionActual.unidad_medida || 'N/A'}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalDefinicion(false)}>Cancelar</Button>
          <Button onClick={handleGuardarDefinicion} disabled={guardando}>
            {guardando ? 'Guardando...' : (editando ? 'Actualizar' : 'Crear')}
          </Button>
        </div>
      </Modal>

      {/* Modal Asignación KPI */}
      <Modal
        isOpen={modalAsignacion}
        onClose={() => setModalAsignacion(false)}
        title="Asignar KPI a Empleado"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Seleccionar Empleado
            </label>
            <select
              value={asignacionActual.empleado_id || ''}
              onChange={(e) => setAsignacionActual({...asignacionActual, empleado_id: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              required
            >
              <option value="">-- Seleccionar Empleado --</option>
              {empleados.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.nombres} {emp.apellidos}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Definición KPI
            </label>
            <select
              value={asignacionActual.definicion_kpi || ''}
              onChange={(e) => setAsignacionActual({...asignacionActual, definicion_kpi: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
            >
              <option value="">Seleccionar KPI...</option>
              {definiciones.map((def) => (
                <option key={def.id} value={def.id}>{def.nombre}</option>
              ))}
            </select>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fecha Inicio
              </label>
              <input
                type="date"
                value={asignacionActual.periodo_inicio || ''}
                onChange={(e) => setAsignacionActual({...asignacionActual, periodo_inicio: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fecha Fin
              </label>
              <input
                type="date"
                value={asignacionActual.periodo_fin || ''}
                onChange={(e) => setAsignacionActual({...asignacionActual, periodo_fin: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              />
            </div>
          </div>
          
          <p className="text-sm text-slate-500">
            El empleado podrá seleccionarse desde la vista de empleados o al crear múltiples asignaciones.
          </p>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalAsignacion(false)}>Cancelar</Button>
          <Button onClick={handleAsignarKPI} disabled={guardando}>
            {guardando ? 'Asignando...' : 'Asignar'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default KPIsPage;
