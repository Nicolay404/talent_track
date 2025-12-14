import React, { useState, useEffect } from 'react';
import { FileText, Download, Eye, Search, Filter } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';

const DocumentosPage: React.FC = () => {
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
      // Filtrar solo documentos del equipo del manager
      const docsFiltrados = docs.filter((doc: any) => doc.visible_para_manager || doc.tipo_documento !== 'privado');
      setDocumentos(docsFiltrados);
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
      alert('Error al descargar el documento');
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
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Documentos del Equipo</h2>
        <p className="text-slate-500 dark:text-slate-400">Consulta los documentos de tu equipo</p>
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Buscar documentos..."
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
              <option value="todos">Todos los tipos</option>
              <option value="evaluacion">Evaluaciones</option>
              <option value="reporte">Reportes</option>
              <option value="certificado">Certificados</option>
              <option value="otro">Otros</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Lista de documentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documentosFiltrados.map((doc) => (
          <Card key={doc.id} className="hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600">
                <FileText size={24} className="text-white" />
              </div>
              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                {doc.tipo_documento}
              </span>
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white mb-2 truncate">{doc.nombre}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
              {doc.descripcion || 'Sin descripción'}
            </p>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
              <span>Subido: {new Date(doc.fecha_subida).toLocaleDateString()}</span>
              <span>{(doc.tamano / 1024).toFixed(2)} KB</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleDescargar(doc.id, doc.nombre)} className="flex-1">
                <Download size={16} className="mr-1" />
                Descargar
              </Button>
              <Button size="sm" variant="outline">
                <Eye size={16} />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {documentosFiltrados.length === 0 && (
        <div className="text-center py-12">
          <FileText size={48} className="mx-auto text-slate-300 dark:text-slate-700 mb-4" />
          <p className="text-slate-500 dark:text-slate-400">No se encontraron documentos</p>
        </div>
      )}
    </div>
  );
};

export default DocumentosPage;
