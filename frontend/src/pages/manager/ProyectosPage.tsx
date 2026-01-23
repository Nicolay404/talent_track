import React, { useState, useEffect } from 'react';
import { 
  FolderOpen, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  MoreVertical,
  ChevronRight,
  X,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { serviciosAPI } from '../../services/serviciosAPI';

interface Proyecto {
  id: string;
  nombre: string;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: string;
  lider_nombre?: string;
  lider: string;
  miembros: string[];
}

const ProyectosPage: React.FC = () => {
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [empleados, setEmpleados] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    fecha_inicio: '',
    fecha_fin: '',
    lider: '',
    miembros: [] as string[]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [proyectosData, empleadosData] = await Promise.all([
        serviciosAPI.proyectos.listar(),
        serviciosAPI.empleados.listarEmpleados()
      ]);
      setProyectos(proyectosData);
      setEmpleados(empleadosData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await serviciosAPI.proyectos.crear(formData);
      setShowModal(false);
      setFormData({
        nombre: '',
        descripcion: '',
        fecha_inicio: '',
        fecha_fin: '',
        lider: '',
        miembros: []
      });
      fetchData();
    } catch (error) {
      console.error('Error al crear proyecto:', error);
      alert('Error al crear el proyecto. Verfique los datos.');
    }
  };

  const handleToggleMember = (empleadoId: string) => {
    setFormData(prev => ({
      ...prev,
      miembros: prev.miembros.includes(empleadoId)
        ? prev.miembros.filter(id => id !== empleadoId)
        : [...prev.miembros, empleadoId]
    }));
  };

  const filteredProjects = proyectos.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (estado: string) => {
    const styles: Record<string, string> = {
      'PLANIFICACION': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      'EN_PROGRESO': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      'FINALIZADO': 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
      'DETENIDO': 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    };
    return styles[estado] || styles['PLANIFICACION'];
  };

  if (loading && proyectos.length === 0) {
    return <div className="p-8 text-center text-slate-500">Cargando proyectos...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Gestión de Proyectos</h2>
          <p className="text-slate-500 dark:text-slate-400">Administra los proyectos y equipos de trabajo</p>
        </div>
        <Button className="gap-2" onClick={() => setShowModal(true)}>
          <Plus size={18} /> Nuevo Proyecto
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <Input 
              className="pl-10" 
              placeholder="Buscar por nombre de proyecto..." 
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" className="gap-2">
            <Filter size={18} /> Filtros
          </Button>
        </div>
      </Card>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredProjects.map((proyecto) => (
          <Card key={proyecto.id} className="hover:shadow-md transition-shadow cursor-pointer group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-brand-50 dark:bg-brand-900/20 rounded-lg text-brand-600 dark:text-brand-400">
                <FolderOpen size={24} />
              </div>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatusBadge(proyecto.estado)}`}>
                {proyecto.estado?.replace('_', ' ')}
              </span>
            </div>
            
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-brand-600 transition-colors">
              {proyecto.nombre}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
              {proyecto.descripcion || 'Sin descripción disponible.'}
            </p>

            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <Calendar size={16} />
                <span>{new Date(proyecto.fecha_inicio).toLocaleDateString()} - {new Date(proyecto.fecha_fin).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <User size={16} />
                <span>Líder: <span className="font-medium text-slate-900 dark:text-white">{proyecto.lider_nombre || 'No asignado'}</span></span>
              </div>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <div className="flex -space-x-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold">
                    U
                  </div>
                ))}
                {proyecto.miembros?.length > 3 && (
                  <div className="w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-brand-100 text-brand-600 flex items-center justify-center text-[10px] font-bold">
                    +{proyecto.miembros.length - 3}
                  </div>
                )}
              </div>
              <ChevronRight size={18} className="text-slate-400" />
            </div>
          </Card>
        ))}

        {filteredProjects.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-500">
            No se encontraron proyectos que coincidan con la búsqueda.
          </div>
        )}
      </div>

      {/* Modal Nuevo Proyecto */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Crear Nuevo Proyecto</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nombre del Proyecto*</label>
                <Input 
                  required 
                  value={formData.nombre}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, nombre: e.target.value})}
                  placeholder="Ej: Migración Cloud 2024" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Descripción</label>
                <textarea 
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm"
                  rows={3}
                  value={formData.descripcion}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({...formData, descripcion: e.target.value})}
                  placeholder="Detalles del proyecto..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Fecha Inicio</label>
                  <Input 
                    type="date" 
                    value={formData.fecha_inicio}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, fecha_inicio: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Fecha Fin</label>
                  <Input 
                    type="date" 
                    value={formData.fecha_fin}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({...formData, fecha_fin: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Líder de Proyecto</label>
                <select 
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-sm"
                  value={formData.lider}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData({...formData, lider: e.target.value})}
                >
                  <option value="">Seleccionar líder...</option>
                  {empleados.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.nombres} {emp.apellidos}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Miembros del Equipo</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 border border-slate-200 dark:border-slate-700 rounded-lg">
                  {empleados.map(emp => (
                    <label key={emp.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 p-1 rounded transition-colors">
                      <input 
                        type="checkbox" 
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        checked={formData.miembros.includes(emp.id)}
                        onChange={() => handleToggleMember(emp.id)}
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-300">{emp.nombres} {emp.apellidos}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancelar</Button>
                <Button type="submit">Crear Proyecto</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ProyectosPage;
