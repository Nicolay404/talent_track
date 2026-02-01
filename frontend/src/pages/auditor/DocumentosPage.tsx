import React, { useState, useEffect } from 'react';
import { FileText, Download, Eye, Search, Filter, Shield } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';
import { useTranslation } from 'react-i18next';

const DocumentosPage: React.FC = () => {
  const { t } = useTranslation();
  const [documentos, setDocumentos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('todos');

  useEffect(() => {
    cargarDocumentos();
  }, []);

  const cargarDocumentos = async () => {
    try {
      const docs = await serviciosAPI.documentos.listarDocumentos();
      setDocumentos(docs);
    } catch (error) {
      console.error('Error al cargar documentos:', error);
    } finally {
      setCargando(false);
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
      alert(t('auditorDocuments.errorDownload'));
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
      <div className="flex items-center gap-3">
        <Shield size={32} className="text-purple-600" />
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('auditorDocuments.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">{t('auditorDocuments.subtitle')}</p>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: t('auditorDocuments.totalDocs'), valor: documentos.length, color: 'from-blue-500 to-blue-600' },
          { label: t('auditorDocuments.contracts'), valor: documentos.filter(d => d.tipo_documento === 'contrato').length, color: 'from-green-500 to-green-600' },
          { label: t('auditorDocuments.payrolls'), valor: documentos.filter(d => d.tipo_documento === 'nomina').length, color: 'from-purple-500 to-purple-600' },
          { label: t('auditorDocuments.evaluations'), valor: documentos.filter(d => d.tipo_documento === 'evaluacion').length, color: 'from-orange-500 to-orange-600' },
        ].map((stat, index) => (
          <Card key={index}>
            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-2`}>
              <FileText size={20} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stat.valor}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
          </Card>
        ))}
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder={t('auditorDocuments.search')}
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
              <option value="todos">{t('auditorDocuments.filters.allTypes')}</option>
              <option value="contrato">{t('auditorDocuments.filters.contracts')}</option>
              <option value="nomina">{t('auditorDocuments.filters.payrolls')}</option>
              <option value="evaluacion">{t('auditorDocuments.filters.evaluations')}</option>
              <option value="certificado">{t('auditorDocuments.filters.certificates')}</option>
              <option value="otro">{t('auditorDocuments.filters.others')}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Tabla de documentos */}
      <Card title={t('auditorDocuments.table.title')}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorDocuments.table.name')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorDocuments.table.type')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorDocuments.table.employee')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorDocuments.table.date')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorDocuments.table.size')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('auditorDocuments.table.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {documentosFiltrados.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <FileText size={16} className="text-brand-600" />
                      <span className="text-sm font-medium text-slate-900 dark:text-white">{doc.nombre}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                      {doc.tipo_documento}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                    {doc.empleado_nombre || 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                    {new Date(doc.fecha_subida).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                    {(doc.tamano / 1024).toFixed(2)} KB
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleDescargar(doc.id, doc.nombre)}>
                        <Download size={14} />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Eye size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {documentosFiltrados.length === 0 && (
        <div className="text-center py-12">
          <FileText size={48} className="mx-auto text-slate-300 dark:text-slate-700 mb-4" />
          <p className="text-slate-500 dark:text-slate-400">{t('auditorDocuments.empty')}</p>
        </div>
      )}
    </div>
  );
};

export default DocumentosPage;
