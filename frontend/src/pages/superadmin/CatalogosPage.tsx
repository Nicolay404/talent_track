import React, { useState, useEffect } from 'react';
import { 
  Calendar, Plus, Edit2, Trash2, Save, X, 
  Sun, Coffee, PartyPopper, Flag 
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';

interface CalendarioLaboral {
  id: number;
  nombre: string;
  ano: number;
  dias_laborables: number[];
  hora_inicio_jornada: string;
  hora_fin_jornada: string;
  horas_jornada: number;
  es_default: boolean;
  activo: boolean;
  feriados: Feriado[];
}

interface Feriado {
  id: number;
  nombre: string;
  fecha: string;
  tipo: string;
  recurrente: boolean;
  activo: boolean;
}

interface TipoAusencia {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  dias_maximo: number | null;
  requiere_aprobacion: boolean;
  requiere_documento: boolean;
  pagado: boolean;
  porcentaje_pago: number;
  color: string;
  activo: boolean;
}

const CatalogosPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'ausencias' | 'calendario' | 'feriados'>('ausencias');
  const [tiposAusencia, setTiposAusencia] = useState<TipoAusencia[]>([]);
  const [calendarios, setCalendarios] = useState<CalendarioLaboral[]>([]);
  const [feriados, setFeriados] = useState<Feriado[]>([]);
  const [cargando, setCargando] = useState(true);
  
  // Modales
  const [modalAusencia, setModalAusencia] = useState(false);
  const [modalFeriado, setModalFeriado] = useState(false);
  const [modalCalendario, setModalCalendario] = useState(false);
  
  // Formularios
  const [ausenciaForm, setAusenciaForm] = useState<Partial<TipoAusencia>>({});
  const [feriadoForm, setFeriadoForm] = useState<Partial<Feriado>>({});
  const [calendarioForm, setCalendarioForm] = useState<Partial<CalendarioLaboral>>({});
  
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [ausencias, cals, fers] = await Promise.all([
        serviciosExtendidos.catalogos.listarTiposAusencia(),
        serviciosExtendidos.calendario.listarCalendarios(),
        serviciosExtendidos.calendario.listarFeriados(new Date().getFullYear()),
      ]);
      setTiposAusencia(ausencias);
      setCalendarios(cals);
      setFeriados(fers);
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setCargando(false);
    }
  };

  // Handlers de Tipos de Ausencia
  const handleGuardarAusencia = async () => {
    try {
      setGuardando(true);
      if (ausenciaForm.id) {
        await serviciosExtendidos.catalogos.actualizarTipoAusencia(ausenciaForm.id, ausenciaForm);
      } else {
        await serviciosExtendidos.catalogos.crearTipoAusencia(ausenciaForm);
      }
      setModalAusencia(false);
      setAusenciaForm({});
      cargarDatos();
    } catch (error) {
      console.error('Error guardando ausencia:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarAusencia = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este tipo de ausencia?')) return;
    try {
      await serviciosExtendidos.catalogos.eliminarTipoAusencia(id);
      cargarDatos();
    } catch (error) {
      console.error('Error eliminando:', error);
    }
  };

  // Handlers de Feriados
  const handleGuardarFeriado = async () => {
    try {
      setGuardando(true);
      if (feriadoForm.id) {
        await serviciosExtendidos.calendario.actualizarFeriado(feriadoForm.id, feriadoForm);
      } else {
        await serviciosExtendidos.calendario.crearFeriado(feriadoForm);
      }
      setModalFeriado(false);
      setFeriadoForm({});
      cargarDatos();
    } catch (error) {
      console.error('Error guardando feriado:', error);
    } finally {
      setGuardando(false);
    }
  };

  const diasSemana = [
    { id: 1, nombre: 'Lun' },
    { id: 2, nombre: 'Mar' },
    { id: 3, nombre: 'Mié' },
    { id: 4, nombre: 'Jue' },
    { id: 5, nombre: 'Vie' },
    { id: 6, nombre: 'Sáb' },
    { id: 7, nombre: 'Dom' },
  ];

  const tiposFeriado = [
    { codigo: 'nacional', nombre: 'Nacional', icono: Flag },
    { codigo: 'regional', nombre: 'Regional', icono: Sun },
    { codigo: 'institucional', nombre: 'Institucional', icono: Coffee },
    { codigo: 'opcional', nombre: 'Opcional', icono: PartyPopper },
  ];

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Calendar size={32} className="text-brand-600" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Catálogos y Parametrización</h2>
            <p className="text-slate-500 dark:text-slate-400">Gestiona tipos de ausencias, calendarios y feriados</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4">
          {[
            { id: 'ausencias', label: 'Tipos de Ausencia', count: tiposAusencia.length },
            { id: 'calendario', label: 'Calendarios Laborales', count: calendarios.length },
            { id: 'feriados', label: 'Feriados', count: feriados.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
              <span className="ml-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full text-xs">
                {tab.count}
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab: Tipos de Ausencia */}
      {activeTab === 'ausencias' && (
        <Card 
          title="Tipos de Permisos y Ausencias"
          action={
            <Button size="sm" onClick={() => { setAusenciaForm({}); setModalAusencia(true); }}>
              <Plus size={16} className="mr-1" /> Nuevo Tipo
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Color</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Código</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Días Máx</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Aprobación</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Pagado</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Estado</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {tiposAusencia.map((tipo) => (
                  <tr key={tipo.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="px-4 py-3">
                      <div 
                        className="w-6 h-6 rounded-full" 
                        style={{ backgroundColor: tipo.color }}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-sm">{tipo.codigo}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{tipo.nombre}</td>
                    <td className="px-4 py-3 text-sm">{tipo.dias_maximo || 'Sin límite'}</td>
                    <td className="px-4 py-3">
                      {tipo.requiere_aprobacion ? (
                        <span className="text-green-600">Sí</span>
                      ) : (
                        <span className="text-slate-400">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {tipo.pagado ? (
                        <span className="text-green-600">{tipo.porcentaje_pago}%</span>
                      ) : (
                        <span className="text-red-500">No pagado</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        tipo.activo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {tipo.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setAusenciaForm(tipo); setModalAusencia(true); }}
                          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleEliminarAusencia(tipo.id)}
                          className="p-1.5 rounded hover:bg-red-100 text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab: Calendarios */}
      {activeTab === 'calendario' && (
        <Card 
          title="Calendarios Laborales"
          action={
            <Button size="sm" onClick={() => { setCalendarioForm({ dias_laborables: [1,2,3,4,5] }); setModalCalendario(true); }}>
              <Plus size={16} className="mr-1" /> Nuevo Calendario
            </Button>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {calendarios.map((cal) => (
              <div key={cal.id} className="p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-slate-900 dark:text-white">{cal.nombre}</h4>
                    <p className="text-sm text-slate-500">Año {cal.ano}</p>
                  </div>
                  {cal.es_default && (
                    <span className="bg-brand-100 text-brand-700 px-2 py-1 rounded text-xs">
                      Por defecto
                    </span>
                  )}
                </div>
                
                <div className="flex gap-1 mb-3">
                  {diasSemana.map((dia) => (
                    <span
                      key={dia.id}
                      className={`w-8 h-8 flex items-center justify-center rounded text-xs ${
                        cal.dias_laborables.includes(dia.id)
                          ? 'bg-brand-100 text-brand-700'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {dia.nombre}
                    </span>
                  ))}
                </div>
                
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  <p>Horario: {cal.hora_inicio_jornada} - {cal.hora_fin_jornada}</p>
                  <p>Jornada: {cal.horas_jornada}h</p>
                  <p>Feriados: {cal.feriados?.length || 0}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab: Feriados */}
      {activeTab === 'feriados' && (
        <Card 
          title={`Feriados ${new Date().getFullYear()}`}
          action={
            <Button size="sm" onClick={() => { setFeriadoForm({}); setModalFeriado(true); }}>
              <Plus size={16} className="mr-1" /> Nuevo Feriado
            </Button>
          }
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {feriados.map((feriado) => {
              const tipoInfo = tiposFeriado.find(t => t.codigo === feriado.tipo);
              const IconoTipo = tipoInfo?.icono || Flag;
              
              return (
                <div 
                  key={feriado.id}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-brand-300 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center">
                      <IconoTipo size={20} className="text-brand-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-900 dark:text-white">{feriado.nombre}</h4>
                      <p className="text-sm text-slate-500">{new Date(feriado.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded">
                          {tipoInfo?.nombre}
                        </span>
                        {feriado.recurrente && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                            Recurrente
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => { setFeriadoForm(feriado); setModalFeriado(true); }}
                        className="p-1 rounded hover:bg-slate-200"
                      >
                        <Edit2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Modal Tipo de Ausencia */}
      <Modal
        isOpen={modalAusencia}
        onClose={() => setModalAusencia(false)}
        title={ausenciaForm.id ? 'Editar Tipo de Ausencia' : 'Nuevo Tipo de Ausencia'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Código</label>
              <input
                type="text"
                value={ausenciaForm.codigo || ''}
                onChange={(e) => setAusenciaForm({...ausenciaForm, codigo: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="VACACIONES"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
              <input
                type="text"
                value={ausenciaForm.nombre || ''}
                onChange={(e) => setAusenciaForm({...ausenciaForm, nombre: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="Vacaciones"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Descripción</label>
            <textarea
              value={ausenciaForm.descripcion || ''}
              onChange={(e) => setAusenciaForm({...ausenciaForm, descripcion: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              rows={2}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Días Máximos</label>
              <input
                type="number"
                value={ausenciaForm.dias_maximo || ''}
                onChange={(e) => setAusenciaForm({...ausenciaForm, dias_maximo: parseInt(e.target.value) || null})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="Sin límite"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Color</label>
              <input
                type="color"
                value={ausenciaForm.color || '#3B82F6'}
                onChange={(e) => setAusenciaForm({...ausenciaForm, color: e.target.value})}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-600"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ausenciaForm.requiere_aprobacion ?? true}
                onChange={(e) => setAusenciaForm({...ausenciaForm, requiere_aprobacion: e.target.checked})}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm">Requiere aprobación</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ausenciaForm.requiere_documento ?? false}
                onChange={(e) => setAusenciaForm({...ausenciaForm, requiere_documento: e.target.checked})}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm">Requiere documento</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ausenciaForm.pagado ?? true}
                onChange={(e) => setAusenciaForm({...ausenciaForm, pagado: e.target.checked})}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm">Es pagado</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ausenciaForm.activo ?? true}
                onChange={(e) => setAusenciaForm({...ausenciaForm, activo: e.target.checked})}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm">Activo</span>
            </label>
          </div>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalAusencia(false)}>Cancelar</Button>
          <Button onClick={handleGuardarAusencia} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>

      {/* Modal Feriado */}
      <Modal
        isOpen={modalFeriado}
        onClose={() => setModalFeriado(false)}
        title={feriadoForm.id ? 'Editar Feriado' : 'Nuevo Feriado'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
            <input
              type="text"
              value={feriadoForm.nombre || ''}
              onChange={(e) => setFeriadoForm({...feriadoForm, nombre: e.target.value})}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="Día del Trabajo"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Fecha</label>
              <input
                type="date"
                value={feriadoForm.fecha || ''}
                onChange={(e) => setFeriadoForm({...feriadoForm, fecha: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tipo</label>
              <select
                value={feriadoForm.tipo || 'nacional'}
                onChange={(e) => setFeriadoForm({...feriadoForm, tipo: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              >
                {tiposFeriado.map(t => (
                  <option key={t.codigo} value={t.codigo}>{t.nombre}</option>
                ))}
              </select>
            </div>
          </div>
          
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={feriadoForm.recurrente ?? false}
              onChange={(e) => setFeriadoForm({...feriadoForm, recurrente: e.target.checked})}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm">Recurrente cada año</span>
          </label>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalFeriado(false)}>Cancelar</Button>
          <Button onClick={handleGuardarFeriado} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default CatalogosPage;
