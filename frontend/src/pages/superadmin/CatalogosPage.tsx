import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Edit2, Trash2, Flag } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import serviciosAPI from '../../services/serviciosAPI';

type CatalogoTab = 'ubicaciones' | 'bancos' | 'sectores';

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

const CatalogosPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<CatalogoTab>('ubicaciones');

  const [paises, setPaises] = useState<Pais[]>([]);
  const [bancos, setBancos] = useState<Banco[]>([]);
  const [sectores, setSectores] = useState<SectorIndustrial[]>([]);
  const [cargando, setCargando] = useState(true);

  const [modalPais, setModalPais] = useState(false);
  const [modalBanco, setModalBanco] = useState(false);
  const [modalSector, setModalSector] = useState(false);

  const [paisForm, setPaisForm] = useState<Partial<Pais>>({});
  const [bancoForm, setBancoForm] = useState<Partial<Banco>>({});
  const [sectorForm, setSectorForm] = useState<Partial<SectorIndustrial>>({});

  const [guardando, setGuardando] = useState(false);

  const cargarCatalogos = async () => {
    try {
      setCargando(true);
      const [paisesResponse, bancosResponse, sectoresResponse] = await Promise.all([
        serviciosAPI.catalogos.obtenerPaises(),
        serviciosAPI.catalogos.obtenerBancos(),
        serviciosAPI.catalogos.obtenerSectores(),
      ]);
      setPaises(paisesResponse);
      setBancos(bancosResponse);
      setSectores(sectoresResponse);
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
            <p className="text-slate-500 dark:text-slate-400">Gestiona países, bancos y sectores industriales</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <nav className="flex gap-4">
          {[
            { id: 'ubicaciones', label: 'Ubicaciones (Países)', count: paises.length },
            { id: 'bancos', label: 'Bancos', count: bancos.length },
            { id: 'sectores', label: 'Sectores', count: sectores.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as CatalogoTab)}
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
    </div>
  );
};

export default CatalogosPage;
