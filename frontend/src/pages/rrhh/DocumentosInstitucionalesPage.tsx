/**
 * Página para gestión de documentos institucionales.
 * Permite ver, crear, editar y gestionar versiones de documentos.
 */
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import documentService from '../../services/core/document.service';
import apiClient from '../../services/apiClient';

// Tipos
interface DocumentoInstitucional {
  id: string;
  codigo: string;
  titulo: string;
  tipo: string;
  tipo_display: string;
  descripcion: string;
  version_actual: string;
  estado: string;
  estado_display: string;
  alcance: string;
  alcance_display: string;
  responsable_nombre: string;
  fecha_emision: string | null;
  fecha_vigencia: string | null;
  requiere_aceptacion: boolean;
  total_versiones: number;
  departamentos_asignados: string[];
  creado_el: string;
}

interface VersionDocumento {
  id: string;
  version: string;
  descripcion_cambios: string;
  editado_por_nombre: string;
  aprobado: boolean;
  fecha_creacion: string;
}

interface ResumenDocumentos {
  total: number;
  vigentes: number;
  borradores: number;
  por_tipo: Record<string, number>;
}

// Modal de nuevo documento
function ModalNuevoDocumento({
  abierto,
  onCerrar,
  onGuardar,
  tipos,
}: {
  abierto: boolean;
  onCerrar: () => void;
  onGuardar: (datos: FormData) => Promise<void>;
  tipos: Array<{ value: string; label: string }>;
}) {
  const { t } = useTranslation();
  const [cargando, setCargando] = useState(false);
  const [formData, setFormData] = useState({
    codigo: '',
    titulo: '',
    tipo: 'politica',
    descripcion: '',
    version_actual: '1.0',
    requiere_aceptacion: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, String(value));
      });
      await onGuardar(data);
      onCerrar();
      setFormData({
        codigo: '',
        titulo: '',
        tipo: 'politica',
        descripcion: '',
        version_actual: '1.0',
        requiere_aceptacion: false,
      });
    } finally {
      setCargando(false);
    }
  };

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {t('rrhh.institutional_documents.newDocument')}
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t('rrhh.institutional_documents.code')} *
              </label>
              <input
                type="text"
                required
                value={formData.codigo}
                onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="POL-001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t('rrhh.institutional_documents.version')}
              </label>
              <input
                type="text"
                value={formData.version_actual}
                onChange={(e) => setFormData({ ...formData, version_actual: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                         bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('rrhh.institutional_documents.title')} *
            </label>
            <input
              type="text"
              required
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('rrhh.institutional_documents.type')} *
            </label>
            <select
              value={formData.tipo}
              onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              {tipos.map((tipo) => (
                <option key={tipo.value} value={tipo.value}>
                  {tipo.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('rrhh.institutional_documents.description')}
            </label>
            <textarea
              rows={3}
              value={formData.descripcion}
              onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md 
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="requiereAceptacion"
              checked={formData.requiere_aceptacion}
              onChange={(e) => setFormData({ ...formData, requiere_aceptacion: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <label htmlFor="requiereAceptacion" className="ml-2 text-sm text-gray-700 dark:text-gray-300">
              {t('rrhh.institutional_documents.requiresAcceptance')}
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-700">
            <button
              type="button"
              onClick={onCerrar}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 
                       bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={cargando}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md 
                       hover:bg-blue-700 disabled:opacity-50"
            >
              {cargando ? t('common.saving', 'Guardando...') : t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Modal de detalle de documento
function ModalDetalleDocumento({
  documento,
  onCerrar,
}: {
  documento: DocumentoInstitucional | null;
  onCerrar: () => void;
}) {
  const { t } = useTranslation();
  const [versiones, setVersiones] = useState<VersionDocumento[]>([]);
  const [cargandoVersiones, setCargandoVersiones] = useState(false);

  useEffect(() => {
    if (documento) {
      setCargandoVersiones(true);
      documentService
        .getVersionesInstitucionales(documento.id)
        .then(setVersiones)
        .catch(console.error)
        .finally(() => setCargandoVersiones(false));
    }
  }, [documento]);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'borrador': return t('rrhh.institutional_documents.draft');
      case 'revision': return t('rrhh.institutional_documents.review');
      case 'aprobado': return t('rrhh.institutional_documents.approved');
      case 'vigente': return t('rrhh.institutional_documents.active');
      case 'obsoleto': return t('rrhh.institutional_documents.obsolete');
      default: return status;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'politica': return t('rrhh.institutional_documents.policies');
      case 'procedimiento': return t('rrhh.institutional_documents.procedures');
      case 'manual': return t('rrhh.institutional_documents.manuals');
      default: return type;
    }
  };

  if (!documento) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b dark:border-gray-700 flex justify-between items-start">
          <div>
            <span className="text-sm text-blue-600 dark:text-blue-400 font-mono">{documento.codigo}</span>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
              {documento.titulo}
            </h3>
          </div>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-500">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Info principal */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500 dark:text-gray-400">{t('rrhh.institutional_documents.type')}:</span>
              <span className="ml-2 text-gray-900 dark:text-white">{getTypeLabel(documento.tipo)}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">{t('rrhh.institutional_documents.status')}:</span>
              <span className={`ml-2 px-2 py-0.5 rounded text-xs font-medium ${documento.estado === 'vigente' ? 'bg-green-100 text-green-800' :
                  documento.estado === 'borrador' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                }`}>
                {getStatusLabel(documento.estado)}
              </span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">{t('rrhh.institutional_documents.version')}:</span>
              <span className="ml-2 text-gray-900 dark:text-white">{documento.version_actual}</span>
            </div>
            <div>
              <span className="text-gray-500 dark:text-gray-400">{t('rrhh.institutional_documents.scope')}:</span>
              <span className="ml-2 text-gray-900 dark:text-white">{documento.alcance_display}</span>
            </div>
          </div>

          {documento.descripcion && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('rrhh.institutional_documents.description')}
              </h4>
              <p className="text-gray-600 dark:text-gray-400 text-sm">{documento.descripcion}</p>
            </div>
          )}

          {/* Unidades asignadas */}
          {documento.departamentos_asignados.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('rrhh.institutional_documents.assignedUnits')}
              </h4>
              <div className="flex flex-wrap gap-2">
                {documento.departamentos_asignados.map((unidad, idx) => (
                  <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                    {unidad}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Historial de versiones */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              {t('rrhh.institutional_documents.versionHistory')}
            </h4>
            {cargandoVersiones ? (
              <div className="text-center py-4">
                <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
              </div>
            ) : versiones.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                {t('rrhh.institutional_documents.noVersions')}
              </p>
            ) : (
              <div className="space-y-3">
                {versiones.map((version) => (
                  <div
                    key={version.id}
                    className="flex items-start justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 dark:text-white">v{version.version}</span>
                        {version.aprobado && (
                          <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded">
                            {t('rrhh.institutional_documents.approved')}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {version.descripcion_cambios}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                        {version.editado_por_nombre} • {new Date(version.fecha_creacion).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Componente principal
export default function DocumentosInstitucionalesPage() {
  const { t } = useTranslation();

  // Estado
  const [documentos, setDocumentos] = useState<DocumentoInstitucional[]>([]);
  const [resumen, setResumen] = useState<ResumenDocumentos | null>(null);
  const [tipos, setTipos] = useState<Array<{ value: string; label: string }>>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [busqueda, setBusqueda] = useState('');

  // Modales
  const [modalNuevo, setModalNuevo] = useState(false);
  const [documentoSeleccionado, setDocumentoSeleccionado] = useState<DocumentoInstitucional | null>(null);

  // Cargar datos
  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [docs, resumenData, tiposData] = await Promise.all([
        documentService.getInstitucionales({ tipo: filtroTipo, estado: filtroEstado }),
        documentService.getResumenInstitucionales(),
        documentService.getTiposInstitucionales(),
      ]);
      setDocumentos(docs);
      setResumen(resumenData);
      setTipos(tiposData);
    } catch (err) {
      console.error('Error cargando documentos:', err);
      setError(t('errors.loadingDocuments', 'Error al cargar documentos'));
    } finally {
      setCargando(false);
    }
  }, [filtroTipo, filtroEstado, t]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'borrador': return t('rrhh.institutional_documents.draft');
      case 'revision': return t('rrhh.institutional_documents.review');
      case 'aprobado': return t('rrhh.institutional_documents.approved');
      case 'vigente': return t('rrhh.institutional_documents.active');
      case 'obsoleto': return t('rrhh.institutional_documents.obsolete');
      default: return status;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'politica': return t('rrhh.institutional_documents.policies');
      case 'procedimiento': return t('rrhh.institutional_documents.procedures');
      case 'manual': return t('rrhh.institutional_documents.manuals');
      default: return type;
    }
  };

  // Filtrar por búsqueda
  const documentosFiltrados = documentos.filter((doc) => {
    if (!busqueda) return true;
    const termino = busqueda.toLowerCase();
    return (
      doc.codigo.toLowerCase().includes(termino) ||
      doc.titulo.toLowerCase().includes(termino) ||
      doc.descripcion?.toLowerCase().includes(termino)
    );
  });

  // Crear documento
  const handleCrearDocumento = async (datos: FormData) => {
    try {
      // Convertir FormData a JSON si el backend no espera multipart para institucionales
      // O usar crearInstitucional si ya lo definimos
      const data = Object.fromEntries(datos.entries());
      await documentService.crearInstitucional(data);
      await cargarDatos();
      setModalNuevo(false);
    } catch (err) {
      console.error('Error creando documento:', err);
    }
  };

  // Aprobar documento
  const handleAprobar = async (id: string) => {
    try {
      // Ajustamos a la acción parcial o detail del ModelViewSet
      await apiClient.patch(`/core/documentos-institucionales/${id}/`, { estado: 'VIGENTE' });
      await cargarDatos();
    } catch (err) {
      console.error('Error aprobando documento:', err);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t('rrhh.institutional_documents.title')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {t('rrhh.institutional_documents.subtitle')}
          </p>
        </div>
        <button
          onClick={() => setModalNuevo(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg 
                   hover:bg-blue-700 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t('rrhh.institutional_documents.newDocument')}
        </button>
      </div>

      {/* Tarjetas de resumen */}
      {resumen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('rrhh.institutional_documents.total')}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{resumen.total}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('rrhh.institutional_documents.active')}
                </p>
                <p className="text-2xl font-bold text-green-600">{resumen.vigentes}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('rrhh.institutional_documents.drafts')}
                </p>
                <p className="text-2xl font-bold text-yellow-600">{resumen.borradores}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {t('rrhh.institutional_documents.policies')}
                </p>
                <p className="text-2xl font-bold text-purple-600">{resumen.por_tipo?.politica || 0}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filtros y búsqueda */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder={t('rrhh.institutional_documents.searchPlaceholder')}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                     bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">{t('rrhh.institutional_documents.allTypes')}</option>
            {tipos.map((tipo) => (
              <option key={tipo.value} value={tipo.value}>{tipo.label}</option>
            ))}
          </select>
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                     bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">{t('rrhh.institutional_documents.allStatuses')}</option>
            <option value="borrador">{t('rrhh.institutional_documents.draft')}</option>
            <option value="revision">{t('rrhh.institutional_documents.review')}</option>
            <option value="aprobado">{t('rrhh.institutional_documents.approved')}</option>
            <option value="vigente">{t('rrhh.institutional_documents.active')}</option>
            <option value="obsoleto">{t('rrhh.institutional_documents.obsolete')}</option>
          </select>
        </div>
      </div>

      {/* Lista de documentos */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {cargando ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-red-600">{error}</div>
        ) : documentosFiltrados.length === 0 ? (
          <div className="p-12 text-center">
            <svg className="w-12 h-12 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="mt-4 text-gray-500 dark:text-gray-400">
              {t('rrhh.institutional_documents.noDocuments')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('rrhh.institutional_documents.code')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('rrhh.institutional_documents.title')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('rrhh.institutional_documents.type')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('rrhh.institutional_documents.version')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('rrhh.institutional_documents.status')}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {documentosFiltrados.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="font-mono text-sm text-blue-600 dark:text-blue-400">{doc.codigo}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{doc.titulo}</p>
                        {doc.descripcion && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                            {doc.descripcion}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600 dark:text-gray-300">{getTypeLabel(doc.tipo)}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600 dark:text-gray-300">v{doc.version_actual}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${doc.estado === 'vigente' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                          doc.estado === 'borrador' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                            doc.estado === 'aprobado' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                              doc.estado === 'obsoleto' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                                'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                        {getStatusLabel(doc.estado)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setDocumentoSeleccionado(doc)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title={t('common.view')}
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                        {doc.estado === 'borrador' && (
                          <button
                            onClick={() => handleAprobar(doc.id)}
                            className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                            title={t('rrhh.institutional_documents.approve')}
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modales */}
      <ModalNuevoDocumento
        abierto={modalNuevo}
        onCerrar={() => setModalNuevo(false)}
        onGuardar={handleCrearDocumento}
        tipos={tipos}
      />

      <ModalDetalleDocumento
        documento={documentoSeleccionado}
        onCerrar={() => setDocumentoSeleccionado(null)}
      />
    </div>
  );
}
