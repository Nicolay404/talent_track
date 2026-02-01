import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Upload, Download, Eye, Trash2, Search, Filter } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';
import documentsService from '../../services/rrhh/documents.service';
import apiClient from '../../services/apiClient';

const DocumentosPage: React.FC = () => {
  const { t } = useTranslation();
  const [documentos, setDocumentos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('todos');
  const [mostrarModalSubida, setMostrarModalSubida] = useState(false);

  useEffect(() => {
    cargarDocumentos();
  }, []);

  const cargarDocumentos = async () => {
    try {
      const data = await documentsService.getDocuments();
      setDocumentos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error al cargar documentos:', error);
      setDocumentos([]);
    } finally {
      setCargando(false);
    }
  };

  const handleSubirDocumento = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    try {
      await documentsService.uploadDocument(formData);
      setMostrarModalSubida(false);
      cargarDocumentos();
    } catch (error) {
      console.error('Error al subir documento:', error);
      alert(t('common.error'));
    }
  };

  const handleDescargar = async (id: number, nombre: string) => {
    try {
      const blob = await serviciosAPI.documentos.descargarDocumento(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nombre;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error al descargar documento:', error);
      alert(t('common.error'));
    }
  };

  const handleEliminar = async (id: number) => {
    if (!confirm(t('rrhh.documents.confirmDelete'))) return;

    try {
      await documentsService.deleteDocument(id);
      cargarDocumentos();
    } catch (error) {
      console.error('Error al eliminar documento:', error);
      alert(t('common.error'));
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'contrato': return t('rrhh.documents.types.contract');
      case 'nomina': return t('rrhh.documents.types.payroll');
      case 'evaluacion': return t('rrhh.documents.types.evaluation');
      case 'certificado': return t('rrhh.documents.types.certificate');
      case 'otro': return t('rrhh.documents.types.other');
      default: return type;
    }
  };

  const documentosFiltrados = documentos.filter(doc => {
    const coincideBusqueda = doc.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      doc.descripcion?.toLowerCase().includes(busqueda.toLowerCase());
    const coincideTipo = tipoFiltro === 'todos' || doc.tipo_documento === tipoFiltro;
    return coincideBusqueda && coincideTipo;
  });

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
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('rrhh.documents.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">{t('rrhh.documents.subtitle')}</p>
        </div>
        <Button onClick={() => setMostrarModalSubida(true)}>
          <Upload size={20} className="mr-2" />
          {t('rrhh.documents.upload')}
        </Button>
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder={t('rrhh.documents.search')}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <select
              value={tipoFiltro}
              onChange={(e) => setTipoFiltro(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="todos">{t('rrhh.documents.types.all')}</option>
              <option value="contrato">{t('rrhh.documents.types.contract')}</option>
              <option value="nomina">{t('rrhh.documents.types.payroll')}</option>
              <option value="evaluacion">{t('rrhh.documents.types.evaluation')}</option>
              <option value="certificado">{t('rrhh.documents.types.certificate')}</option>
              <option value="otro">{t('rrhh.documents.types.other')}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Lista de documentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documentosFiltrados.map((doc) => (
          <Card key={doc.id} className="hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600">
                <FileText size={24} className="text-white" />
              </div>
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                {getTypeLabel(doc.tipo_documento)}
              </span>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2 truncate">{doc.nombre}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
              {doc.descripcion || t('rrhh.documents.noDescription')}
            </p>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
              <span>{t('rrhh.documents.uploaded')}: {new Date(doc.fecha_subida).toLocaleDateString()}</span>
              <span>{(doc.tamano / 1024).toFixed(2)} KB</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleDescargar(doc.id, doc.nombre)}>
                <Download size={16} className="mr-1" />
                {t('rrhh.documents.download')}
              </Button>
              <Button size="sm" variant="outline" className="text-red-600 border-red-300 hover:bg-red-50" onClick={() => handleEliminar(doc.id)}>
                <Trash2 size={16} />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {documentosFiltrados.length === 0 && (
        <div className="text-center py-12">
          <FileText size={48} className="mx-auto text-slate-300 dark:text-slate-700 mb-4" />
          <p className="text-slate-500 dark:text-slate-400">{t('rrhh.documents.noDocuments')}</p>
        </div>
      )}

      {/* Modal de subida */}
      {mostrarModalSubida && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{t('rrhh.documents.modal.title')}</h3>
            <form onSubmit={handleSubirDocumento} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('rrhh.documents.modal.name')}
                </label>
                <input
                  type="text"
                  name="nombre"
                  required
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('rrhh.documents.modal.type')}
                </label>
                <select
                  name="tipo_documento"
                  required
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="contrato">{t('rrhh.documents.types.contract')}</option>
                  <option value="nomina">{t('rrhh.documents.types.payroll')}</option>
                  <option value="evaluacion">{t('rrhh.documents.types.evaluation')}</option>
                  <option value="certificado">{t('rrhh.documents.types.certificate')}</option>
                  <option value="otro">{t('rrhh.documents.types.other')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('rrhh.documents.modal.description')}
                </label>
                <textarea
                  name="descripcion"
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('rrhh.documents.modal.file')}
                </label>
                <input
                  type="file"
                  name="archivo"
                  required
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setMostrarModalSubida(false)}>
                  {t('rrhh.documents.modal.cancel')}
                </Button>
                <Button type="submit">{t('rrhh.documents.modal.upload')}</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DocumentosPage;
