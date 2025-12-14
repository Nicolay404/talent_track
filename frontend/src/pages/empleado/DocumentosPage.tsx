import React, { useState, useEffect } from 'react';
import { FileText, Download, Eye, Search } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';
import { useAuth } from '../../hooks/useAuth';

const DocumentosPage: React.FC = () => {
  const { usuario } = useAuth();
  const [documentos, setDocumentos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    cargarDocumentos();
  }, []);

  const cargarDocumentos = async () => {
    try {
      const docs = await serviciosAPI.documentos.listarDocumentos();
      // Filtrar solo documentos del empleado actual
      const misDocs = docs.filter((doc: any) => doc.empleado === usuario?.id);
      setDocumentos(misDocs);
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

  const documentosFiltrados = documentos.filter(doc =>
    doc.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    doc.descripcion?.toLowerCase().includes(busqueda.toLowerCase())
  );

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
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mis Documentos</h2>
        <p className="text-slate-500 dark:text-slate-400">Consulta y descarga tus documentos personales</p>
      </div>

      {/* Búsqueda */}
      <Card>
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
      </Card>

      {/* Categorías de documentos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { tipo: 'contrato', label: 'Contratos', cantidad: documentos.filter(d => d.tipo_documento === 'contrato').length, color: 'from-blue-500 to-blue-600' },
          { tipo: 'nomina', label: 'Nóminas', cantidad: documentos.filter(d => d.tipo_documento === 'nomina').length, color: 'from-green-500 to-green-600' },
          { tipo: 'certificado', label: 'Certificados', cantidad: documentos.filter(d => d.tipo_documento === 'certificado').length, color: 'from-purple-500 to-purple-600' },
          { tipo: 'evaluacion', label: 'Evaluaciones', cantidad: documentos.filter(d => d.tipo_documento === 'evaluacion').length, color: 'from-orange-500 to-orange-600' },
        ].map((cat) => (
          <Card key={cat.tipo} className="cursor-pointer hover:shadow-lg transition-shadow">
            <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${cat.color} flex items-center justify-center mb-3`}>
              <FileText size={24} className="text-white" />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white">{cat.label}</h3>
            <p className="text-2xl font-bold text-brand-600 mt-1">{cat.cantidad}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">documentos</p>
          </Card>
        ))}
      </div>

      {/* Lista de documentos */}
      <Card title="Todos mis documentos">
        <div className="space-y-3">
          {documentosFiltrados.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
              <div className="flex items-center gap-4 flex-1">
                <div className="p-2 rounded-lg bg-brand-100 dark:bg-brand-900">
                  <FileText size={24} className="text-brand-600 dark:text-brand-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-slate-900 dark:text-white truncate">{doc.nombre}</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {doc.descripcion || 'Sin descripción'}
                  </p>
                  <div className="flex gap-4 mt-1 text-xs text-slate-400">
                    <span>Tipo: {doc.tipo_documento}</span>
                    <span>Subido: {new Date(doc.fecha_subida).toLocaleDateString()}</span>
                    <span>{(doc.tamano / 1024).toFixed(2)} KB</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => handleDescargar(doc.id, doc.nombre)}>
                  <Download size={16} className="mr-1" />
                  Descargar
                </Button>
                <Button size="sm" variant="outline">
                  <Eye size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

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
