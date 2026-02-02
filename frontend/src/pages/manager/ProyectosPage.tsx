import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  AlertCircle,
  Flag,
  Trash2,
  Users
} from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { serviciosAPI, servicioHitos } from '../../services/serviciosAPI';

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
  progreso?: number;
  total_tareas?: number;
  total_hitos?: number;
  hitos_completados?: number;
  miembros_detalle?: Array<{
    id: string;
    nombre: string;
    puesto: string;
    email: string;
  }>;
}

const ProyectosPage: React.FC = () => {
  const navegar = useNavigate();
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [empleados, setEmpleados] = useState<any[]>([]);
  const [perfilUsuario, setPerfilUsuario] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showHitosPanel, setShowHitosPanel] = useState(false);
  const [showDetailPanel, setShowDetailPanel] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Proyecto | null>(null);
  const [hitos, setHitos] = useState<any[]>([]);
  const [loadingHitos, setLoadingHitos] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Hito form state
  const [hitoData, setHitoData] = useState({
    nombre: '',
    fecha_entrega: '',
    descripcion: ''
  });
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
      const [proyectosData, empleadosData, miPerfil] = await Promise.all([
        serviciosAPI.proyectos.listar(),
        serviciosAPI.empleados.listarEmpleados(),
        serviciosAPI.empleados.obtenerMiPerfil().catch(() => null)
      ]);
      setProyectos(proyectosData);
      setEmpleados(empleadosData);
      setPerfilUsuario(miPerfil);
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

  const handleNavigateToTasks = (proyectoId: string) => {
    navegar(`/manager/tareas?proyectoId=${proyectoId}`);
  };

  const handleOpenDetail = (proyecto: Proyecto) => {
    setSelectedProject(proyecto);
    setShowDetailPanel(true);
  };

  const abrirModalNuevo = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      fecha_inicio: '',
      fecha_fin: '',
      lider: perfilUsuario?.id?.toString() || '',
      miembros: []
    });
    setShowModal(true);
  };

  const handleToggleMember = (empleadoId: string) => {
    setFormData(prev => ({
      ...prev,
      miembros: prev.miembros.includes(empleadoId)
        ? prev.miembros.filter(id => id !== empleadoId)
        : [...prev.miembros, empleadoId]
    }));
  };

  const handleOpenHitos = async (e: React.MouseEvent, proyectoId: string) => {
    e.stopPropagation();
    setSelectedProjectId(proyectoId);
    setShowHitosPanel(true);
    fetchHitos(proyectoId);
  };

  const fetchHitos = async (proyectoId: string) => {
    try {
      setLoadingHitos(true);
      const data = await servicioHitos.listarPorProyecto(proyectoId);
      setHitos(data);
    } catch (error) {
      console.error('Error al cargar hitos:', error);
    } finally {
      setLoadingHitos(false);
    }
  };

  const handleCreateHito = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    try {
      await servicioHitos.crear({
        ...hitoData,
        proyecto: selectedProjectId
      });
      setHitoData({ nombre: '', fecha_entrega: '', descripcion: '' });
      fetchHitos(selectedProjectId);
      fetchData(); // Refresh project counts
    } catch (error) {
      console.error('Error al crear hito:', error);
    }
  };

  const handleToggleHito = async (hitoId: string, completado: boolean) => {
    try {
      await servicioHitos.actualizar(hitoId, { completado: !completado });
      if (selectedProjectId) fetchHitos(selectedProjectId);
      fetchData(); // Refresh project counts
    } catch (error) {
      console.error('Error al actualizar hito:', error);
    }
  };

  const handleDeleteHito = async (hitoId: string) => {
    if (!window.confirm('¿Estás seguro de eliminar este hito?')) return;
    try {
      await servicioHitos.eliminar(hitoId);
      if (selectedProjectId) fetchHitos(selectedProjectId);
      fetchData(); // Refresh project counts
    } catch (error) {
      console.error('Error al eliminar hito:', error);
    }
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
        <Button className="gap-2" onClick={abrirModalNuevo}>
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
          <Card 
            key={proyecto.id} 
            className="hover:shadow-md transition-shadow cursor-pointer group"
            onClick={() => handleOpenDetail(proyecto)}
          >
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

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Progreso equipo</span>
                <span className="text-xs font-bold text-brand-600 dark:text-brand-400">{proyecto.progreso || 0}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-brand-500 transition-all duration-500 ease-out"
                  style={{ width: `${proyecto.progreso || 0}%` }}
                />
              </div>
              <div className="mt-1 text-[10px] text-slate-400">
                {proyecto.total_tareas || 0} tareas totales
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <Calendar size={16} />
                <span>{new Date(proyecto.fecha_inicio).toLocaleDateString()} - {new Date(proyecto.fecha_fin).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <User size={16} />
                <span>Líder: <span className="font-medium text-slate-900 dark:text-white">{proyecto.lider_nombre || 'No asignado'}</span></span>
              </div>
              <div className="pt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full gap-2 text-xs h-8 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 hover:text-brand-600"
                  onClick={(e) => handleOpenHitos(e, proyecto.id)}
                >
                  <Flag size={14} className={proyecto.hitos_completados === proyecto.total_hitos && proyecto.total_hitos! > 0 ? 'text-green-500' : 'text-slate-400'} />
                  Hitos: {proyecto.hitos_completados}/{proyecto.total_hitos} completados
                </Button>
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

      {/* Panel Lateral de Hitos */}
      {showHitosPanel && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-slate-900/40 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col animate-slide-in-right">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Flag className="text-brand-500" /> Hitos del Proyecto
                </h3>
                <p className="text-xs text-slate-500 mt-1">Fases clave y entregables</p>
              </div>
              <button 
                onClick={() => setShowHitosPanel(false)}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Formulario rápido */}
              <form onSubmit={handleCreateHito} className="p-4 bg-brand-50 dark:bg-brand-900/10 rounded-xl border border-brand-100 dark:border-brand-900/20 space-y-3">
                <p className="text-xs font-bold text-brand-700 dark:text-brand-400 uppercase tracking-wider">Nuevo Hito</p>
                <Input 
                  placeholder="Nombre del hito..." 
                  className="bg-white dark:bg-slate-800"
                  required
                  value={hitoData.nombre}
                  onChange={e => setHitoData({...hitoData, nombre: e.target.value})}
                />
                <div className="flex gap-2">
                  <Input 
                    type="date" 
                    className="bg-white dark:bg-slate-800 text-xs" 
                    required
                    value={hitoData.fecha_entrega}
                    onChange={e => setHitoData({...hitoData, fecha_entrega: e.target.value})}
                  />
                  <Button type="submit" size="sm" className="whitespace-nowrap">
                    <Plus size={16} /> Agregar
                  </Button>
                </div>
              </form>

              {/* Lista de Hitos */}
              <div className="space-y-4">
                {loadingHitos ? (
                  <div className="text-center py-10 text-slate-400">Cargando hitos...</div>
                ) : hitos.length === 0 ? (
                  <div className="text-center py-10 bg-slate-50 dark:bg-slate-800/30 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                    <Flag className="mx-auto text-slate-300 mb-2" size={32} />
                    <p className="text-sm text-slate-500">No hay hitos definidos todavía.</p>
                  </div>
                ) : (
                  hitos.map((hito) => (
                    <div 
                      key={hito.id} 
                      className={`group p-4 rounded-xl border transition-all ${
                        hito.completado 
                          ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-75' 
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-brand-300 shadow-sm'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <button 
                          onClick={() => handleToggleHito(hito.id, hito.completado)}
                          className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                            hito.completado 
                              ? 'bg-green-500 border-green-500 text-white' 
                              : 'border-slate-300 dark:border-slate-600 hover:border-brand-500'
                          }`}
                        >
                          {hito.completado && <CheckCircle size={14} />}
                        </button>
                        <div className="flex-1">
                          <h4 className={`text-sm font-bold ${hito.completado ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                            {hito.nombre}
                          </h4>
                          <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                            <span className="flex items-center gap-1">
                              <Calendar size={12} /> {new Date(hito.fecha_entrega).toLocaleDateString()}
                            </span>
                            {new Date(hito.fecha_entrega) < new Date() && !hito.completado && (
                              <span className="text-red-500 font-bold flex items-center gap-1">
                                <AlertCircle size={12} /> Atrasado
                              </span>
                            )}
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDeleteHito(hito.id)}
                          className="text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500">Total completados:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {hitos.filter(h => h.completado).length} / {hitos.length}
                </span>
              </div>
              <div className="mt-2 w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-green-500 transition-all duration-500"
                  style={{ width: `${hitos.length > 0 ? (hitos.filter(h => h.completado).length / hitos.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Panel Detalle de Proyecto */}
      {showDetailPanel && selectedProject && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-slate-900/40 backdrop-blur-[2px]">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col animate-slide-in-right">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Detalle del Proyecto</h3>
                <span className={`mt-1 inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${getStatusBadge(selectedProject.estado)}`}>
                  {selectedProject.estado.replace('_', ' ')}
                </span>
              </div>
              <button onClick={() => setShowDetailPanel(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              {/* Info Básica */}
              <section>
                <h4 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2">{selectedProject.nombre}</h4>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {selectedProject.descripcion || 'Sin descripción adicional.'}
                </p>
              </section>

              {/* Estadísticas */}
              <section className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-500 font-medium mb-1">Tareas completadas</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{selectedProject.progreso || 0}%</p>
                  <div className="mt-2 w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-500" style={{ width: `${selectedProject.progreso}%` }} />
                  </div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-500 font-medium mb-1">Hitos alcanzados</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                    {selectedProject.hitos_completados}/{selectedProject.total_hitos}
                  </p>
                  <div className="mt-2 w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500" style={{ width: `${selectedProject.total_hitos ? (selectedProject.hitos_completados! / selectedProject.total_hitos!) * 100 : 0}%` }} />
                  </div>
                </div>
              </section>

              {/* Equipo */}
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Users size={18} className="text-slate-400" />
                  <h5 className="font-bold text-slate-900 dark:text-white">Equipo del Proyecto</h5>
                </div>
                
                <div className="space-y-3">
                  {/* Líder */}
                  <div className="flex items-center gap-3 p-3 bg-brand-50/50 dark:bg-brand-900/10 rounded-xl border border-brand-100/50 dark:border-brand-900/20">
                    <div className="w-10 h-10 rounded-full bg-brand-500 text-white flex items-center justify-center font-bold">
                      {selectedProject.lider_nombre?.[0] || 'L'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedProject.lider_nombre}</p>
                      <p className="text-[10px] text-brand-600 font-bold uppercase tracking-wider">Líder de Proyecto</p>
                    </div>
                  </div>

                  {/* Miembros (excluyendo al líder para no repetir) */}
                  {selectedProject.miembros_detalle && selectedProject.miembros_detalle.filter(m => m.nombre !== selectedProject.lider_nombre).length > 0 ? (
                    selectedProject.miembros_detalle
                      .filter(m => m.nombre !== selectedProject.lider_nombre)
                      .map(miembro => (
                        <div key={miembro.id} className="flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors">
                          <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 flex items-center justify-center font-bold">
                            {miembro.nombre[0]}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">{miembro.nombre}</p>
                            <p className="text-xs text-slate-500">{miembro.puesto}</p>
                          </div>
                        </div>
                      ))
                  ) : (
                    <p className="text-sm text-slate-400 italic text-center py-4">Sin otros miembros asignados.</p>
                  )}
                </div>
              </section>
            </div>

            <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => {
                  setShowDetailPanel(false);
                  handleOpenHitos({ stopPropagation: () => {} } as any, selectedProject.id);
                }}
              >
                <Flag size={18} /> Gestionar Hitos
              </Button>
              <Button 
                className="gap-2"
                onClick={() => handleNavigateToTasks(selectedProject.id)}
              >
                Ver Tablero de Tareas <ChevronRight size={18} />
              </Button>
            </div>
          </div>
        </div>
      )}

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
