import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Edit2, Trash2, Flag } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import serviciosAPI from '../../services/serviciosAPI';

type CatalogoTab = 'ubicaciones' | 'bancos' | 'sectores' | 'ausencias' | 'contratos';

interface Pais {
  id: number;
  nombre: string;
  codigo_iso: string;
  moneda_oficial: string;
  simbolo_moneda: string;
}

interface Banco {
  id: number;
  nombre: string;
  codigo_swift?: string | null;
  pais: number;
  pais_nombre?: string;
}

interface SectorIndustrial {
  id: number;
  nombre: string;
}

interface TipoAusencia {
  id: number;
  nombre: string;
  es_remunerado: boolean;
  requiere_soporte: boolean;
  activo: boolean;
}

interface TipoContrato {
  id: number;
  nombre: string;
  descripcion?: string;
  activo: boolean;
}

const CatalogosPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CatalogoTab>('ubicaciones');

  const [paises, setPaises] = useState<Pais[]>([]);
  const [bancos, setBancos] = useState<Banco[]>([]);
  const [sectores, setSectores] = useState<SectorIndustrial[]>([]);
  const [tiposAusencia, setTiposAusencia] = useState<TipoAusencia[]>([]);
  const [tiposContrato, setTiposContrato] = useState<TipoContrato[]>([]);
  const [cargando, setCargando] = useState(true);

  const [modalPais, setModalPais] = useState(false);
  const [modalBanco, setModalBanco] = useState(false);
  const [modalSector, setModalSector] = useState(false);
  const [modalAusencia, setModalAusencia] = useState(false);
  const [modalContrato, setModalContrato] = useState(false);

  const [paisForm, setPaisForm] = useState<Partial<Pais>>({});
  const [bancoForm, setBancoForm] = useState<Partial<Banco>>({});
  const [sectorForm, setSectorForm] = useState<Partial<SectorIndustrial>>({});
  const [ausenciaForm, setAusenciaForm] = useState<Partial<TipoAusencia>>({});
  const [contratoForm, setContratoForm] = useState<Partial<TipoContrato>>({});

  const [guardando, setGuardando] = useState(false);

  const cargarCatalogos = async () => {
    try {
      setCargando(true);
      const [paisesResponse, bancosResponse, sectoresResponse, ausenciasResponse, contratosResponse] = await Promise.all([
        serviciosAPI.catalogos.obtenerPaises(),
        serviciosAPI.catalogos.obtenerBancos(),
        serviciosAPI.catalogos.obtenerSectores(),
        serviciosAPI.catalogos.obtenerTiposAusencia(),
        serviciosAPI.catalogos.obtenerTiposContrato(),
      ]);
      setPaises(paisesResponse);
      setBancos(bancosResponse);
      setSectores(sectoresResponse);
      setTiposAusencia(ausenciasResponse);
      setTiposContrato(contratosResponse);
    } catch (error) {
      console.error('Error cargando catálogos:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarCatalogos();
  }, []);

  const handleGuardarPais = async () => {
    try {
      setGuardando(true);
      if (paisForm.id) {
        await serviciosAPI.catalogos.editarPais(paisForm.id, paisForm);
      } else {
        await serviciosAPI.catalogos.crearPais(paisForm);
      }
      setModalPais(false);
      setPaisForm({});
      cargarCatalogos();
    } catch (error) {
      console.error('Error guardando país:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarPais = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este país?')) return;
    try {
      await serviciosAPI.catalogos.eliminarPais(id);
      cargarCatalogos();
    } catch (error) {
      console.error('Error eliminando país:', error);
    }
  };

  const handleGuardarBanco = async () => {
    try {
      setGuardando(true);
      if (bancoForm.id) {
        await serviciosAPI.catalogos.editarBanco(bancoForm.id, bancoForm);
      } else {
        await serviciosAPI.catalogos.crearBanco(bancoForm);
      }
      setModalBanco(false);
      setBancoForm({});
      cargarCatalogos();
    } catch (error) {
      console.error('Error guardando banco:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarBanco = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este banco?')) return;
    try {
      await serviciosAPI.catalogos.eliminarBanco(id);
      cargarCatalogos();
    } catch (error) {
      console.error('Error eliminando banco:', error);
    }
  };

  const handleGuardarSector = async () => {
    try {
      setGuardando(true);
      if (sectorForm.id) {
        await serviciosAPI.catalogos.editarSector(sectorForm.id, sectorForm);
      } else {
        await serviciosAPI.catalogos.crearSector(sectorForm);
      }
      setModalSector(false);
      setSectorForm({});
      cargarCatalogos();
    } catch (error) {
      console.error('Error guardando sector:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarSector = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este sector?')) return;
    try {
      await serviciosAPI.catalogos.eliminarSector(id);
      cargarCatalogos();
    } catch (error) {
      console.error('Error eliminando sector:', error);
    }
  };

  const handleGuardarAusencia = async () => {
    try {
      setGuardando(true);
      if (ausenciaForm.id) {
        await serviciosAPI.catalogos.editarTipoAusencia(ausenciaForm.id, ausenciaForm);
      } else {
        await serviciosAPI.catalogos.crearTipoAusencia(ausenciaForm);
      }
      setModalAusencia(false);
      setAusenciaForm({});
      cargarCatalogos();
    } catch (error) {
      console.error('Error guardando tipo de ausencia:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarAusencia = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este tipo de ausencia?')) return;
    try {
      await serviciosAPI.catalogos.eliminarTipoAusencia(id);
      cargarCatalogos();
    } catch (error) {
      console.error('Error eliminando tipo de ausencia:', error);
    }
  };

  const handleGuardarContrato = async () => {
    try {
      setGuardando(true);
      if (contratoForm.id) {
        await serviciosAPI.catalogos.editarTipoContrato(contratoForm.id, contratoForm);
      } else {
        await serviciosAPI.catalogos.crearTipoContrato(contratoForm);
      }
      setModalContrato(false);
      setContratoForm({});
      cargarCatalogos();
    } catch (error) {
      console.error('Error guardando tipo de contrato:', error);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarContrato = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este tipo de contrato?')) return;
    try {
      await serviciosAPI.catalogos.eliminarTipoContrato(id);
      cargarCatalogos();
    } catch (error) {
      console.error('Error eliminando tipo de contrato:', error);
    }
  };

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
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Catálogos Globales</h2>
            <p className="text-slate-500 dark:text-slate-400">Gestiona configuración del sistema: ubicaciones, bancos, sectores, ausencias y contratos</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4 overflow-x-auto">
          {[
            { id: 'ubicaciones', label: 'Ubicaciones (Países)', count: paises.length },
            { id: 'bancos', label: 'Bancos', count: bancos.length },
            { id: 'sectores', label: 'Sectores', count: sectores.length },
            { id: 'ausencias', label: 'Tipos de Ausencia', count: tiposAusencia.length },
            { id: 'contratos', label: 'Tipos de Contrato', count: tiposContrato.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as CatalogoTab)}
              className={`py-3 px-4 font-medium text-sm border-b-2 transition-colors whitespace-nowrap ${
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

      {/* Tab: Países */}
      {activeTab === 'ubicaciones' && (
        <Card
          title="Países"
          action={
            <Button size="sm" onClick={() => { setPaisForm({}); setModalPais(true); }}>
              <Plus size={16} className="mr-1" /> Nuevo País
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Bandera</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Código ISO</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Moneda</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {paises.map((pais) => (
                  <tr key={pais.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="px-4 py-3 text-xl">
                      {/* Pequeño truco: usar bandera emoji aproximada por código ISO si aplica */}
                      <span role="img" aria-label={pais.nombre}>
                        {pais.codigo_iso === 'EC' && '🇪🇨'}
                        {pais.codigo_iso === 'MX' && '🇲🇽'}
                        {pais.codigo_iso === 'CO' && '🇨🇴'}
                        {pais.codigo_iso === 'PE' && '🇵🇪'}
                        {!['EC','MX','CO','PE'].includes(pais.codigo_iso) && <Flag size={18} />}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{pais.nombre}</td>
                    <td className="px-4 py-3 font-mono text-sm">{pais.codigo_iso}</td>
                    <td className="px-4 py-3 text-sm">
                      {pais.simbolo_moneda} {pais.moneda_oficial}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setPaisForm(pais); setModalPais(true); }}
                          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleEliminarPais(pais.id)}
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

      {/* Tab: Bancos */}
      {activeTab === 'bancos' && (
        <Card
          title="Bancos"
          action={
            <Button size="sm" onClick={() => { setBancoForm({}); setModalBanco(true); }}>
              <Plus size={16} className="mr-1" /> Nuevo Banco
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">País</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">SWIFT</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {bancos.map((banco) => (
                  <tr key={banco.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{banco.nombre}</td>
                    <td className="px-4 py-3 text-sm">{banco.pais_nombre || paises.find(p => p.id === banco.pais)?.nombre || '—'}</td>
                    <td className="px-4 py-3 font-mono text-sm">{banco.codigo_swift || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setBancoForm(banco); setModalBanco(true); }}
                          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleEliminarBanco(banco.id)}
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

      {/* Tab: Sectores */}
      {activeTab === 'sectores' && (
        <Card
          title="Sectores Industriales"
          action={
            <Button size="sm" onClick={() => { setSectorForm({}); setModalSector(true); }}>
              <Plus size={16} className="mr-1" /> Nuevo Sector
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {sectores.map((sector) => (
                  <tr key={sector.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{sector.nombre}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setSectorForm(sector); setModalSector(true); }}
                          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleEliminarSector(sector.id)}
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

      {/* Tab: Tipos de Ausencia */}
      {activeTab === 'ausencias' && (
        <Card
          title="Tipos de Ausencia"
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
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Es Remunerado</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Requiere Justificante</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Activo</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {tiposAusencia.map((ausencia) => (
                  <tr key={ausencia.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{ausencia.nombre}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        ausencia.es_remunerado 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {ausencia.es_remunerado ? 'Sí' : 'No'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        ausencia.requiere_soporte 
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' 
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                      }`}>
                        {ausencia.requiere_soporte ? 'Sí' : 'No'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        ausencia.activo 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {ausencia.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setAusenciaForm(ausencia); setModalAusencia(true); }}
                          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleEliminarAusencia(ausencia.id)}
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

      {/* Tab: Tipos de Contrato */}
      {activeTab === 'contratos' && (
        <Card
          title="Tipos de Contrato"
          action={
            <Button size="sm" onClick={() => { setContratoForm({}); setModalContrato(true); }}>
              <Plus size={16} className="mr-1" /> Nuevo Tipo
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Activo</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 dark:text-slate-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {tiposContrato.map((contrato) => (
                  <tr key={contrato.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{contrato.nombre}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{contrato.descripcion || '—'}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        contrato.activo 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {contrato.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setContratoForm(contrato); setModalContrato(true); }}
                          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleEliminarContrato(contrato.id)}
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

      {/* Modal País */}
      <Modal
        isOpen={modalPais}
        onClose={() => setModalPais(false)}
        title={paisForm.id ? 'Editar País' : 'Nuevo País'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
              <input
                type="text"
                value={paisForm.nombre || ''}
                onChange={(e) => setPaisForm({ ...paisForm, nombre: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="Ecuador"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Código ISO</label>
              <input
                type="text"
                maxLength={2}
                value={paisForm.codigo_iso || ''}
                onChange={(e) => setPaisForm({ ...paisForm, codigo_iso: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 uppercase"
                placeholder="EC"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Moneda</label>
              <input
                type="text"
                maxLength={3}
                value={paisForm.moneda_oficial || ''}
                onChange={(e) => setPaisForm({ ...paisForm, moneda_oficial: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 uppercase"
                placeholder="USD"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Símbolo</label>
              <input
                type="text"
                maxLength={5}
                value={paisForm.simbolo_moneda || ''}
                onChange={(e) => setPaisForm({ ...paisForm, simbolo_moneda: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                placeholder="$"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalPais(false)}>Cancelar</Button>
          <Button onClick={handleGuardarPais} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>

      {/* Modal Banco */}
      <Modal
        isOpen={modalBanco}
        onClose={() => setModalBanco(false)}
        title={bancoForm.id ? 'Editar Banco' : 'Nuevo Banco'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
            <input
              type="text"
              value={bancoForm.nombre || ''}
              onChange={(e) => setBancoForm({ ...bancoForm, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="Banco Pichincha"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">País</label>
              <select
                value={bancoForm.pais || ''}
                onChange={(e) => setBancoForm({ ...bancoForm, pais: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              >
                <option value="">Selecciona un país</option>
                {paises.map((pais) => (
                  <option key={pais.id} value={pais.id}>
                    {pais.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Código SWIFT (opcional)</label>
              <input
                type="text"
                value={bancoForm.codigo_swift || ''}
                onChange={(e) => setBancoForm({ ...bancoForm, codigo_swift: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 uppercase"
                placeholder="PICHECEQ"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalBanco(false)}>Cancelar</Button>
          <Button onClick={handleGuardarBanco} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>

      {/* Modal Sector */}
      <Modal
        isOpen={modalSector}
        onClose={() => setModalSector(false)}
        title={sectorForm.id ? 'Editar Sector' : 'Nuevo Sector'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
            <input
              type="text"
              value={sectorForm.nombre || ''}
              onChange={(e) => setSectorForm({ ...sectorForm, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="Tecnología"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalSector(false)}>Cancelar</Button>
          <Button onClick={handleGuardarSector} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>

      {/* Modal Tipo de Ausencia */}
      <Modal
        isOpen={modalAusencia}
        onClose={() => setModalAusencia(false)}
        title={ausenciaForm.id ? 'Editar Tipo de Ausencia' : 'Nuevo Tipo de Ausencia'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
            <input
              type="text"
              value={ausenciaForm.nombre || ''}
              onChange={(e) => setAusenciaForm({ ...ausenciaForm, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="Ej: Vacaciones, Maternidad, Enfermedad"
            />
          </div>
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ausenciaForm.es_remunerado ?? true}
                onChange={(e) => setAusenciaForm({ ...ausenciaForm, es_remunerado: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Es Remunerado (IMPORTANTE para nómina)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ausenciaForm.requiere_soporte ?? false}
                onChange={(e) => setAusenciaForm({ ...ausenciaForm, requiere_soporte: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Requiere Justificante</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ausenciaForm.activo ?? true}
                onChange={(e) => setAusenciaForm({ ...ausenciaForm, activo: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Activo</span>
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

      {/* Modal Tipo de Contrato */}
      <Modal
        isOpen={modalContrato}
        onClose={() => setModalContrato(false)}
        title={contratoForm.id ? 'Editar Tipo de Contrato' : 'Nuevo Tipo de Contrato'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre</label>
            <input
              type="text"
              value={contratoForm.nombre || ''}
              onChange={(e) => setContratoForm({ ...contratoForm, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
              placeholder="Ej: Indefinido, Plazo Fijo, Servicios Profesionales"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Descripción (Opcional)</label>
            <textarea
              value={contratoForm.descripcion || ''}
              onChange={(e) => setContratoForm({ ...contratoForm, descripcion: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 resize-none"
              placeholder="Descripción de la modalidad contractual"
              rows={3}
            />
          </div>
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={contratoForm.activo ?? true}
                onChange={(e) => setContratoForm({ ...contratoForm, activo: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300"
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Activo</span>
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button variant="outline" onClick={() => setModalContrato(false)}>Cancelar</Button>
          <Button onClick={handleGuardarContrato} disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default CatalogosPage;
