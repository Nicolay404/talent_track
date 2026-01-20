import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, Edit, Trash2, Download, Copy, 
  Eye, Filter, Search, FileSignature, Calendar,
  User, Building, CheckCircle, Clock, AlertTriangle
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import { serviciosExtendidos } from '../../../services/serviciosExtendidos';
import apiClient from '../../../services/apiClient';
import contractService from '../../../services/contract.service';

interface PlantillaContrato {
  id: string;
  nombre: string;
  descripcion: string;
  tipo_contrato: string;
  contenido: string;
  variables: string[];
  activo: boolean;
  version: number;
}

interface Contrato {
  id: string;
  plantilla: PlantillaContrato;
  empleado: {
    id: string;
    nombre_completo: string;
    email: string;
  };
  fecha_inicio: string;
  fecha_fin?: string;
  estado: string;
  contenido_generado: string;
  firmado_el?: string;
  creado_el: string;
}

const ContratosPage: React.FC = () => {
  const [tab, setTab] = useState<'plantillas' | 'contratos'>('plantillas');
  const [plantillas, setPlantillas] = useState<PlantillaContrato[]>([]);
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modalPlantilla, setModalPlantilla] = useState(false);
  const [modalContrato, setModalContrato] = useState(false);
  const [modalPreview, setModalPreview] = useState(false);
  const [plantillaActual, setPlantillaActual] = useState<Partial<PlantillaContrato>>({});
  const [contratoActual, setContratoActual] = useState<Partial<Contrato>>({});
  const [previewContenido, setPreviewContenido] = useState('');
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
      const [plantillasData, contratosData] = await Promise.all([
        contractService.getPlantillas(),
        contractService.listarContratos(),
      ]);
      setPlantillas(Array.isArray(plantillasData) ? plantillasData : []);
      setContratos(Array.isArray(contratosData) ? contratosData : []);
    } catch (error) {
      console.error('Error cargando datos:', error);
      setPlantillas([]);
      setContratos([]);
    } finally {
      setCargando(false);
    }
  };

  // Handlers Plantillas
  const handleNuevaPlantilla = () => {
    setPlantillaActual({
      nombre: '',
      descripcion: '',
      tipo_contrato: 'indefinido',
      contenido: `CONTRATO DE TRABAJO

Entre {{empresa_nombre}}, en adelante "EL EMPLEADOR", y {{empleado_nombre}}, con identificación {{empleado_identificacion}}, en adelante "EL TRABAJADOR", se celebra el presente contrato de trabajo bajo las siguientes condiciones:

PRIMERA: OBJETO
El TRABAJADOR se compromete a prestar sus servicios personales al EMPLEADOR en el cargo de {{cargo}}.

SEGUNDA: LUGAR DE TRABAJO
El TRABAJADOR desempeñará sus funciones en {{direccion_trabajo}}.

TERCERA: JORNADA DE TRABAJO
La jornada de trabajo será de {{horas_semanales}} horas semanales.

CUARTA: REMUNERACIÓN
El TRABAJADOR recibirá como remuneración la cantidad de {{salario}} mensual.

QUINTA: DURACIÓN
El presente contrato tendrá una duración {{tipo_duracion}}, iniciando el {{fecha_inicio}}.

SEXTA: OBLIGACIONES DEL TRABAJADOR
- Cumplir con las funciones asignadas
- Respetar el horario establecido
- Mantener confidencialidad de la información

SÉPTIMA: OBLIGACIONES DEL EMPLEADOR
- Pagar puntualmente la remuneración acordada
- Proporcionar los medios necesarios para el trabajo
- Respetar los derechos laborales del trabajador

Firmado en {{ciudad}}, el {{fecha_firma}}.


________________________                    ________________________
EL EMPLEADOR                                EL TRABAJADOR
`,
      variables: ['empresa_nombre', 'empleado_nombre', 'empleado_identificacion', 'cargo', 'direccion_trabajo', 'horas_semanales', 'salario', 'tipo_duracion', 'fecha_inicio', 'ciudad', 'fecha_firma'],
      activo: true,
    });
    setEditando(false);
    setModalPlantilla(true);
  };

  const handleEditarPlantilla = (plantilla: PlantillaContrato) => {
    setPlantillaActual(plantilla);
    setEditando(true);
    setModalPlantilla(true);
  };

  const handleGuardarPlantilla = async () => {
    try {
      setGuardando(true);
      const payload: any = {
        ...plantillaActual,
        empresa: (window as any).empresaId || "1",
        variables_detectadas: extractionVariables(plantillaActual.contenido || ""),
      };
      
      await contractService.savePlantilla(payload);
      setModalPlantilla(false);
      cargarDatos();
    } catch (error) {
      console.error('Error guardando plantilla:', error);
    } finally {
      setGuardando(false);
    }
  };

  const extractionVariables = (contenido: string) => {
    const regex = /\{\{(\w+)\}\}/g;
    const variables: any = {};
    let match;
    while ((match = regex.exec(contenido)) !== null) {
      variables[match[1]] = "";
    }
    return variables;
  };

  const handleEliminarPlantilla = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta plantilla?')) return;
    
    try {
      await apiClient.delete(`/api/rrhh/plantillas-contrato/${id}/`);
      cargarDatos();
    } catch (error) {
      console.error('Error eliminando plantilla:', error);
    }
  };

  const handleDuplicarPlantilla = async (plantilla: PlantillaContrato) => {
    try {
      await serviciosExtendidos.contratos.crearPlantillaContrato({
        ...plantilla,
        nombre: `${plantilla.nombre} (Copia)`,
        id: undefined,
      });
      cargarDatos();
    } catch (error) {
      console.error('Error duplicando plantilla:', error);
    }
  };

  // Handlers Contratos
  const handleGenerarContrato = async (contratoId: string) => {
    try {
      await serviciosExtendidos.contratos.generarContrato(contratoId);
      alert('Contrato generado exitosamente');
    } catch (error) {
      console.error('Error generando contrato:', error);
    }
  };

  const handleVerPreview = (contrato: Contrato) => {
    setPreviewContenido(contrato.contenido_generado || contrato.plantilla.contenido);
    setModalPreview(true);
  };

  const getColorEstado = (estado: string) => {
    const colores: Record<string, string> = {
      'borrador': 'bg-slate-100 text-slate-700',
      'pendiente': 'bg-yellow-100 text-yellow-700',
      'activo': 'bg-green-100 text-green-700',
      'firmado': 'bg-blue-100 text-blue-700',
      'vencido': 'bg-red-100 text-red-700',
      'cancelado': 'bg-red-100 text-red-500',
    };
    return colores[estado] || colores['borrador'];
  };

  const tiposContrato = [
    { codigo: 'indefinido', nombre: 'Indefinido' },
    { codigo: 'temporal', nombre: 'Temporal' },
    { codigo: 'obra_labor', nombre: 'Obra o Labor' },
    { codigo: 'aprendizaje', nombre: 'Aprendizaje' },
    { codigo: 'practicas', nombre: 'Prácticas' },
  ];

  const contratosFiltrados = contratos.filter(contrato =>
    (filtroEstado === 'todos' || contrato.estado === filtroEstado) &&
    (busqueda === '' || 
      contrato.empleado.nombre_completo.toLowerCase().includes(busqueda.toLowerCase()) ||
      contrato.empleado.email.toLowerCase().includes(busqueda.toLowerCase()))
  );

  // Extraer variables del contenido
  const extraerVariables = (contenido: string) => {
    const regex = /\{\{(\w+)\}\}/g;
    const variables: string[] = [];
    let match;
    while ((match = regex.exec(contenido)) !== null) {
      if (!variables.includes(match[1])) {
        variables.push(match[1]);
      }
    }
    return variables;
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileSignature size={32} className="text-brand-600" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Contratos</h2>
            <p className="text-slate-500 dark:text-slate-400">Gestión de plantillas y contratos laborales</p>
          </div>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <FileText size={24} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{plantillas.length}</p>
              <p className="text-sm text-slate-500">Plantillas</p>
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
                {contratos.filter(c => c.estado === 'activo').length}
              </p>
              <p className="text-sm text-slate-500">Contratos Activos</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
              <Clock size={24} className="text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {contratos.filter(c => c.estado === 'pendiente').length}
              </p>
              <p className="text-sm text-slate-500">Pendientes Firma</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertTriangle size={24} className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {contratos.filter(c => c.estado === 'vencido').length}
              </p>
              <p className="text-sm text-slate-500">Por Vencer</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setTab('plantillas')}
          className={`px-4 py-2 font-medium transition-colors ${
            tab === 'plantillas'
              ? 'text-brand-600 border-b-2 border-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileText size={16} className="inline mr-2" />
          Plantillas
        </button>
        <button
          onClick={() => setTab('contratos')}
          className={`px-4 py-2 font-medium transition-colors ${
            tab === 'contratos'
              ? 'text-brand-600 border-b-2 border-brand-600'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileSignature size={16} className="inline mr-2" />
          Contratos
        </button>
      </div>

      {/* Tab: Plantillas */}
      {tab === 'plantillas' && (
        <>
          <div className="flex justify-end">
            <Button onClick={handleNuevaPlantilla}>
              <Plus size={16} className="mr-1" /> Nueva Plantilla
            </Button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cargando ? (
              <div className="col-span-full flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
              </div>
            ) : !Array.isArray(plantillas) || plantillas.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <FileText size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500">No hay plantillas configuradas</p>
                <Button onClick={handleNuevaPlantilla} className="mt-4">
                  <Plus size={16} className="mr-1" /> Crear Primera Plantilla
                </Button>
              </div>
            ) : (
              plantillas.map((plantilla) => (
                <Card key={plantilla.id}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center">
                        <FileText size={20} className="text-brand-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-900 dark:text-white">{plantilla.nombre}</h4>
                        <span className="text-xs text-slate-500">v{plantilla.version}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs ${plantilla.activo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {plantilla.activo ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>
                  
                  <p className="text-sm text-slate-500 mb-3">{plantilla.descripcion || 'Sin descripción'}</p>
                  
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-2 py-1 rounded text-xs bg-brand-100 text-brand-700 capitalize">
                      {plantilla.tipo_contrato.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-500">
                      {plantilla.variables.length} variables
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center pt-3 border-t">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => handleEditarPlantilla(plantilla)}>
                        <Edit size={14} />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDuplicarPlantilla(plantilla)}>
                        <Copy size={14} />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleEliminarPlantilla(plantilla.id)}>
                        <Trash2 size={14} className="text-red-500" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </>
      )}

      {/* Tab: Contratos */}
      {tab === 'contratos' && (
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
                    placeholder="Buscar por empleado..."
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
                  <option value="borrador">Borrador</option>
                  <option value="pendiente">Pendiente</option>
                  <option value="activo">Activo</option>
                  <option value="firmado">Firmado</option>
                  <option value="vencido">Vencido</option>
                </select>
              </div>
            </div>
          </Card>

          <Card title={`Contratos (${contratosFiltrados.length})`}>
            {cargando ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
              </div>
            ) : !Array.isArray(contratosFiltrados) || contratosFiltrados.length === 0 ? (
              <div className="text-center py-12">
                <FileSignature size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500">No hay contratos registrados</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Empleado</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Plantilla</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Vigencia</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold">Estado</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {contratosFiltrados.map((contrato) => (
                      <tr key={contrato.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                              <User size={20} className="text-brand-600" />
                            </div>
                            <div>
                              <p className="font-medium">{contrato.empleado.nombre_completo}</p>
                              <p className="text-sm text-slate-500">{contrato.empleado.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{contrato.plantilla.nombre}</p>
                          <p className="text-sm text-slate-500 capitalize">{contrato.plantilla.tipo_contrato.replace('_', ' ')}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm">
                            <div className="flex items-center gap-1">
                              <Calendar size={12} className="text-slate-400" />
                              {new Date(contrato.fecha_inicio).toLocaleDateString()}
                            </div>
                            {contrato.fecha_fin && (
                              <p className="text-slate-500">
                                hasta {new Date(contrato.fecha_fin).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-1 rounded text-xs ${getColorEstado(contrato.estado)}`}>
                            {contrato.estado}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleVerPreview(contrato)}
                            >
                              <Eye size={14} />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGenerarContrato(contrato.id)}
                            >
                              <Download size={14} />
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
        </>
      )}

      {/* Modal Plantilla */}
      <Modal
        isOpen={modalPlantilla}
        onClose={() => setModalPlantilla(false)}
        title={editando ? 'Editar Plantilla' : 'Nueva Plantilla'}
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nombre
              </label>
              <input
                type="text"
                value={plantillaActual.nombre || ''}
                onChange={(e) => setPlantillaActual({...plantillaActual, nombre: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="Ej: Contrato Indefinido Estándar"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Descripción
              </label>
              <input
                type="text"
                value={plantillaActual.descripcion || ''}
                onChange={(e) => setPlantillaActual({...plantillaActual, descripcion: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="Descripción breve..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tipo de Contrato
              </label>
              <select
                value={plantillaActual.tipo_contrato || 'indefinido'}
                onChange={(e) => setPlantillaActual({...plantillaActual, tipo_contrato: e.target.value})}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              >
                {tiposContrato.map((tipo) => (
                  <option key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="flex items-center gap-2 cursor-pointer mt-6">
                <input
                  type="checkbox"
                  checked={plantillaActual.activo ?? true}
                  onChange={(e) => setPlantillaActual({...plantillaActual, activo: e.target.checked})}
                  className="rounded border-slate-300"
                />
                <span className="text-sm">Plantilla Activa</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Contenido del Contrato
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Usa {"{{variable}}"} para definir campos dinámicos
            </p>
            <textarea
              value={plantillaActual.contenido || ''}
              onChange={(e) => {
                const contenido = e.target.value;
                const variables = extraerVariables(contenido);
                setPlantillaActual({...plantillaActual, contenido, variables});
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 font-mono text-sm"
              rows={15}
              placeholder="Escribe el contenido del contrato..."
            />
          </div>

          {plantillaActual.variables && plantillaActual.variables.length > 0 && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
              <h4 className="text-sm font-medium mb-2">Variables detectadas:</h4>
              <div className="flex flex-wrap gap-2">
                {plantillaActual.variables.map((variable) => (
                  <span key={variable} className="px-2 py-1 rounded text-xs bg-brand-100 text-brand-700">
                    {"{{"}{variable}{"}}"}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalPlantilla(false)}>Cancelar</Button>
          <Button onClick={handleGuardarPlantilla} disabled={guardando}>
            {guardando ? 'Guardando...' : (editando ? 'Actualizar' : 'Crear')}
          </Button>
        </div>
      </Modal>

      {/* Modal Preview */}
      <Modal
        isOpen={modalPreview}
        onClose={() => setModalPreview(false)}
        title="Vista Previa del Contrato"
      >
        <div className="max-h-[70vh] overflow-y-auto">
          <div className="p-4 bg-white border rounded-lg whitespace-pre-wrap font-serif text-sm">
            {previewContenido}
          </div>
        </div>
        
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalPreview(false)}>Cerrar</Button>
          <Button>
            <Download size={16} className="mr-1" /> Descargar PDF
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default ContratosPage;
