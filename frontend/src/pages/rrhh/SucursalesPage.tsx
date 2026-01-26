import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Edit, Trash2, Building2, Filter, Download, Folder, Users, ChevronRight, ChevronDown } from 'lucide-react';
import { toast } from 'react-toastify';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { branchService } from '../../services/branch.service';
import { Sucursal } from '../../types';

const SucursalesPage: React.FC = () => {
  const [sucursales, establecerSucursales] = useState<Sucursal[]>([]);
  const [sucursalesFiltradas, establecerSucursalesFiltradas] = useState<Sucursal[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroActivo, establecerFiltroActivo] = useState<'todos' | 'activos' | 'inactivos'>('activos');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalEliminar, establecerModalEliminar] = useState(false);
  const [sucursalSeleccionada, establecerSucursalSeleccionada] = useState<Sucursal | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);
  const [nodosExpandidos, establecerNodosExpandidos] = useState<Set<number>>(new Set());

  // Funciones para el arbol
  const alternarNodo = (id: number) => {
    const nuevosExpandidos = new Set(nodosExpandidos);
    if (nuevosExpandidos.has(id)) {
      nuevosExpandidos.delete(id);
    } else {
      nuevosExpandidos.add(id);
    }
    establecerNodosExpandidos(nuevosExpandidos);
  };

  const construirArbol = (lista: Sucursal[], padreId: number | null = null): any[] => {
    return lista
      .filter(s => {
        if (padreId === null) {
          return !s.sucursal_padre || !lista.find(p => p.id === s.sucursal_padre);
        }
        return s.sucursal_padre === padreId;
      })
      .map(s => ({
        ...s,
        hijos: construirArbol(lista, s.id)
      }));
  };

  const sucursalesArbol = useMemo(() => construirArbol(sucursalesFiltradas), [sucursalesFiltradas]);

  const renderIcono = (tipo: string) => {
    switch (tipo) {
      case 'SEDE': return <Building2 className="h-5 w-5 text-brand-600" />;
      case 'DEPARTAMENTO': return <Folder className="h-5 w-5 text-amber-500" />;
      case 'AREA': return <Users className="h-5 w-5 text-blue-500" />;
      default: return <Building2 className="h-5 w-5 text-slate-400" />;
    }
  };

  // Estados del formulario
  const [formulario, establecerFormulario] = useState({
    nombre: '',
    tipo: 'SEDE' as 'SEDE' | 'AREA' | 'DEPARTAMENTO',
    ubicacion: '',
    estado: 'ACTIVO' as 'ACTIVO' | 'INACTIVO' | 'ELIMINADO',
    sucursal_padre: '',
  });

  useEffect(() => {
    cargarSucursales();
  }, []);

  useEffect(() => {
    filtrarSucursales();
  }, [sucursales, busqueda, filtroActivo]);

  const cargarSucursales = async () => {
    try {
      establecerCargando(true);
      const datos = await branchService.getAll();
      establecerSucursales(datos);
    } catch (error) {
      console.error('Error al cargar sucursales:', error);
      toast.error('Error al obtener datos de sucursales del servidor.');
    } finally {
      establecerCargando(false);
    }
  };

  const filtrarSucursales = () => {
    let resultado = sucursales;

    // Filtrar por búsqueda
    if (busqueda) {
      const terminoBusqueda = busqueda.toLowerCase();
      resultado = resultado.filter(
        (suc) =>
          suc.nombre.toLowerCase().includes(terminoBusqueda) ||
          suc.ubicacion?.toLowerCase().includes(terminoBusqueda)
      );
    }

    // Filtrar por estado
    if (filtroActivo === 'activos') {
      resultado = resultado.filter((suc) => suc.estado === 'ACTIVO');
    } else if (filtroActivo === 'inactivos') {
      resultado = resultado.filter((suc) => suc.estado !== 'ACTIVO');
    }

    establecerSucursalesFiltradas(resultado);
  };

  const abrirModalNuevo = () => {
    establecerModoEdicion(false);
    establecerSucursalSeleccionada(null);
    establecerFormulario({
      nombre: '',
      tipo: 'SEDE',
      ubicacion: '',
      estado: 'ACTIVO',
      sucursal_padre: '',
    });
    establecerModalAbierto(true);
  };

  const abrirModalEditar = (sucursal: Sucursal) => {
    establecerModoEdicion(true);
    establecerSucursalSeleccionada(sucursal);
    establecerFormulario({
      nombre: sucursal.nombre,
      tipo: sucursal.tipo,
      ubicacion: sucursal.ubicacion || '',
      estado: sucursal.estado,
      sucursal_padre: sucursal.sucursal_padre?.toString() || '',
    });
    establecerModalAbierto(true);
  };

  const abrirModalEliminar = (sucursal: Sucursal) => {
    establecerSucursalSeleccionada(sucursal);
    establecerModalEliminar(true);
  };

  const manejarCambioFormulario = (campo: string, valor: any) => {
    establecerFormulario((prev) => ({ ...prev, [campo]: valor }));
  };

  const guardarSucursal = async () => {
    try {
      if (formulario.sucursal_padre && modoEdicion && sucursalSeleccionada && parseInt(formulario.sucursal_padre) === sucursalSeleccionada.id) {
        toast.warning('Una sucursal no puede ser padre de sí misma.');
        return;
      }

      const datosSucursal: any = {
        ...formulario,
        sucursal_padre: formulario.sucursal_padre ? parseInt(formulario.sucursal_padre) : null,
      };

      if (modoEdicion && sucursalSeleccionada) {
        await branchService.update(sucursalSeleccionada.id, datosSucursal);
        toast.success('Sucursal actualizada con éxito');
      } else {
        await branchService.create(datosSucursal);
        toast.success('Sucursal creada con éxito');
      }

      establecerModalAbierto(false);
      cargarSucursales();
    } catch (error) {
      console.error('Error al guardar sucursal:', error);
      toast.error('Error al procesar la sucursal. Revise los campos.');
    }
  };

  const eliminarSucursal = async () => {
    if (!sucursalSeleccionada) return;

    try {
      await branchService.delete(sucursalSeleccionada.id);
      toast.success('Sucursal eliminada');
      establecerModalEliminar(false);
      cargarSucursales();
    } catch (error) {
      console.error('Error al eliminar sucursal:', error);
      toast.error('No se pudo eliminar la sucursal. Puede tener dependencias.');
    }
  };

  const exportarSucursales = () => {
    // Crear CSV con los datos de sucursales
    const encabezados = ['Nombre', 'Tipo', 'Ubicación', 'Estado'];
    const filas = sucursalesFiltradas.map((suc) => [
      suc.nombre,
      suc.tipo,
      suc.ubicacion || '',
      suc.estado,
    ]);

    const csv = [encabezados, ...filas].map((fila) => fila.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sucursales_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando sucursales...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Gestión de Sucursales</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {sucursalesFiltradas.length} de {sucursales.length} sucursales
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={exportarSucursales}
            className="flex items-center gap-2"
          >
            <Download size={16} />
            Exportar
          </Button>
          <Button
            onClick={abrirModalNuevo}
            className="flex items-center gap-2"
          >
            <Plus size={16} />
            Nueva Sucursal
          </Button>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={16} />
              <Input
                type="text"
                placeholder="Buscar sucursales..."
                value={busqueda}
                onChange={(e) => establecerBusqueda(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant={filtroActivo === 'todos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('todos')}
            >
              Todos
            </Button>
            <Button
              variant={filtroActivo === 'activos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('activos')}
            >
              Activos
            </Button>
            <Button
              variant={filtroActivo === 'inactivos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('inactivos')}
            >
              Inactivos
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabla */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Nombre
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Ubicación
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-700">
              {(() => {
                const renderFilas = (nodos: any[], nivel = 0): React.ReactNode => {
                  return nodos.map((sucursal) => {
                    const tieneHijos = sucursal.hijos && sucursal.hijos.length > 0;
                    const expandido = nodosExpandidos.has(sucursal.id);

                    return (
                      <React.Fragment key={sucursal.id}>
                        <tr className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center" style={{ paddingLeft: `${nivel * 2}rem` }}>
                              <div className="w-6 flex items-center justify-center mr-1">
                                {tieneHijos && (
                                  <button 
                                    onClick={() => alternarNodo(sucursal.id)} 
                                    className="text-slate-400 hover:text-brand-600 transition-colors"
                                  >
                                    {expandido ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                  </button>
                                )}
                              </div>
                              <div className="mr-3">
                                {renderIcono(sucursal.tipo)}
                              </div>
                              <div className="text-sm font-medium text-slate-900 dark:text-white">
                                {sucursal.nombre}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              sucursal.tipo === 'SEDE'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                : sucursal.tipo === 'AREA'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                            }`}>
                              {sucursal.tipo}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                            {sucursal.ubicacion || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              sucursal.estado === 'ACTIVO'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                            }`}>
                              {sucursal.estado}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => abrirModalEditar(sucursal)}
                                className="flex items-center gap-1"
                              >
                                <Edit size={14} />
                                Editar
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => abrirModalEliminar(sucursal)}
                                className="flex items-center gap-1 text-red-600 hover:text-red-700"
                              >
                                <Trash2 size={14} />
                                Eliminar
                              </Button>
                            </div>
                          </td>
                        </tr>
                        {expandido && tieneHijos && renderFilas(sucursal.hijos, nivel + 1)}
                      </React.Fragment>
                    );
                  });
                };
                return renderFilas(sucursalesArbol);
              })()}
            </tbody>
          </table>
        </div>
        {sucursalesFiltradas.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="mx-auto h-12 w-12 text-slate-400" />
            <h3 className="mt-2 text-sm font-medium text-slate-900 dark:text-white">No hay sucursales</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Comienza creando tu primera sucursal.
            </p>
            <div className="mt-6">
              <Button onClick={abrirModalNuevo}>
                <Plus size={16} className="mr-2" />
                Nueva Sucursal
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal Nuevo/Editar */}
      <Modal
        isOpen={modalAbierto}
        onClose={() => establecerModalAbierto(false)}
        title={modoEdicion ? 'Editar Sucursal' : 'Nueva Sucursal'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nombre *
            </label>
            <Input
              type="text"
              value={formulario.nombre}
              onChange={(e) => manejarCambioFormulario('nombre', e.target.value)}
              placeholder="Nombre de la sucursal"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tipo *
            </label>
            <select
              value={formulario.tipo}
              onChange={(e) => manejarCambioFormulario('tipo', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
            >
              <option value="SEDE">Sede</option>
              <option value="AREA">Área</option>
              <option value="DEPARTAMENTO">Departamento</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Ubicación
            </label>
            <Input
              type="text"
              value={formulario.ubicacion}
              onChange={(e) => manejarCambioFormulario('ubicacion', e.target.value)}
              placeholder="Dirección o ubicación"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Estado *
            </label>
            <select
              value={formulario.estado}
              onChange={(e) => manejarCambioFormulario('estado', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
            >
              <option value="ACTIVO">Activo</option>
              <option value="INACTIVO">Inactivo</option>
              <option value="ELIMINADO">Eliminado</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Sucursal Padre (opcional)
            </label>
            <select
              value={formulario.sucursal_padre}
              onChange={(e) => manejarCambioFormulario('sucursal_padre', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
            >
              <option value="">-- Ninguna (Es raíz) --</option>
              {sucursales
                .filter(s => !modoEdicion || (sucursalSeleccionada && s.id !== sucursalSeleccionada.id))
                .map((sucursal) => (
                  <option key={sucursal.id} value={sucursal.id}>
                    {sucursal.nombre} ({sucursal.tipo})
                  </option>
                ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="outline" onClick={() => establecerModalAbierto(false)}>
            Cancelar
          </Button>
          <Button onClick={guardarSucursal}>
            {modoEdicion ? 'Actualizar' : 'Crear'} Sucursal
          </Button>
        </div>
      </Modal>

      {/* Modal Eliminar */}
      <Modal
        isOpen={modalEliminar}
        onClose={() => establecerModalEliminar(false)}
        title="Eliminar Sucursal"
      >
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900 mb-4">
            <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
            ¿Eliminar sucursal?
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            Esta acción no se puede deshacer. Se eliminará permanentemente la sucursal{' '}
            <span className="font-medium">{sucursalSeleccionada?.nombre}</span>.
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => establecerModalEliminar(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={eliminarSucursal}>
              Eliminar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SucursalesPage;