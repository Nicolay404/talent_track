import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Edit, Trash2, Building2, Filter, Download, Folder, Users, ChevronRight, ChevronDown } from 'lucide-react';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { branchService } from '../../services/branch.service';
import { Sucursal } from '../../types';
import NewBranchModal from './modals/NewBranchModal';

const SucursalesPage: React.FC = () => {
  const { t } = useTranslation();
  const [sucursales, establecerSucursales] = useState<Sucursal[]>([]);
  const [sucursalesFiltradas, establecerSucursalesFiltradas] = useState<Sucursal[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [filtroActivo, establecerFiltroActivo] = useState<'todos' | 'activos' | 'inactivos'>('activos');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalEliminar, establecerModalEliminar] = useState(false);
  const [sucursalSeleccionada, establecerSucursalSeleccionada] = useState<Sucursal | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);
  const [nodosExpandidos, establecerNodosExpandidos] = useState<Set<string>>(new Set());

  // Funciones para el arbol
  const alternarNodo = (id: string) => {
    const nuevosExpandidos = new Set(nodosExpandidos);
    if (nuevosExpandidos.has(id)) {
      nuevosExpandidos.delete(id);
    } else {
      nuevosExpandidos.add(id);
    }
    establecerNodosExpandidos(nuevosExpandidos);
  };

  const construirArbol = (lista: Sucursal[], padreId: string | null = null): any[] => {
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
      toast.error(t('rrhh.branches.messages.errorFetch'));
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
      if (formulario.sucursal_padre && modoEdicion && sucursalSeleccionada && formulario.sucursal_padre === sucursalSeleccionada.id) {
        toast.warning(t('rrhh.branches.modal.selfParentWarning'));
        return;
      }

      const datosSucursal: any = {
        ...formulario,
        sucursal_padre: formulario.sucursal_padre || null,
      };

      if (modoEdicion && sucursalSeleccionada) {
        await branchService.update(sucursalSeleccionada.id, datosSucursal);
        toast.success(t('rrhh.branches.messages.updateSuccess'));
      } else {
        await branchService.create(datosSucursal);
        toast.success(t('rrhh.branches.messages.createSuccess'));
      }

      establecerModalAbierto(false);
      cargarSucursales();
    } catch (error) {
      console.error('Error al guardar sucursal:', error);
      toast.error(t('rrhh.branches.messages.errorSave'));
    }
  };

  const eliminarSucursal = async () => {
    if (!sucursalSeleccionada) return;

    try {
      await branchService.delete(sucursalSeleccionada.id);
      toast.success(t('rrhh.branches.messages.deleteSuccess'));
      establecerModalEliminar(false);
      cargarSucursales();
    } catch (error) {
      console.error('Error al eliminar sucursal:', error);
      toast.error(t('rrhh.branches.messages.errorDelete'));
    }
  };

  const exportarSucursales = () => {
    // Crear CSV con los datos de sucursales
    const encabezados = [
      t('rrhh.branches.table.name'),
      t('rrhh.branches.table.type'),
      t('rrhh.branches.table.location'),
      t('rrhh.branches.table.status')
    ];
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
          <p className="text-slate-500 dark:text-slate-400">{t('common.loading') || 'Cargando...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('rrhh.branches.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {t('rrhh.branches.subtitle', { count: sucursalesFiltradas.length, total: sucursales.length })}
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={exportarSucursales}
            className="flex items-center gap-2"
          >
            <Download size={16} />
            {t('rrhh.branches.export')}
          </Button>
          <Button
            onClick={abrirModalNuevo}
            className="flex items-center gap-2"
          >
            <Plus size={16} />
            {t('rrhh.branches.newBranch')}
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
                placeholder={t('rrhh.branches.searchPlaceholder')}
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
              {t('rrhh.branches.filters.all')}
            </Button>
            <Button
              variant={filtroActivo === 'activos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('activos')}
            >
              {t('rrhh.branches.filters.active')}
            </Button>
            <Button
              variant={filtroActivo === 'inactivos' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerFiltroActivo('inactivos')}
            >
              {t('rrhh.branches.filters.inactive')}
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
                  {t('rrhh.branches.table.name')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('rrhh.branches.table.type')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('rrhh.branches.table.location')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('rrhh.branches.table.status')}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t('rrhh.branches.table.actions')}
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
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${sucursal.tipo === 'SEDE'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                : sucursal.tipo === 'AREA'
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                              }`}>
                              {t(`rrhh.branches.types.${sucursal.tipo}`) || sucursal.tipo}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                            {sucursal.ubicacion || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${sucursal.estado === 'ACTIVO'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              }`}>
                              {sucursal.estado === 'ACTIVO' ? t('common.active') : t('common.inactive')}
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
                                {t('common.edit')}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => abrirModalEliminar(sucursal)}
                                className="flex items-center gap-1 text-red-600 hover:text-red-700"
                              >
                                <Trash2 size={14} />
                                {t('common.delete')}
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
            <h3 className="mt-2 text-sm font-medium text-slate-900 dark:text-white">{t('rrhh.branches.empty.title')}</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t('rrhh.branches.empty.description')}
            </p>
            <div className="mt-6">
              <Button onClick={abrirModalNuevo}>
                <Plus size={16} className="mr-2" />
                {t('rrhh.branches.newBranch')}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal Nuevo/Editar */}
      <NewBranchModal
        isOpen={modalAbierto}
        onClose={() => establecerModalAbierto(false)}
        onSave={async (datos) => {
          try {
            if (modoEdicion && sucursalSeleccionada) {
              await branchService.update(sucursalSeleccionada.id, datos);
              toast.success(t('rrhh.branches.messages.updateSuccess'));
            } else {
              await branchService.create(datos);
              toast.success(t('rrhh.branches.messages.createSuccess'));
            }
            establecerModalAbierto(false);
            cargarSucursales();
          } catch (error) {
            toast.error(t('rrhh.branches.messages.errorSave'));
          }
        }}
        sucursal={sucursalSeleccionada}
        sucursalesPadre={sucursales}
      />

      {/* Modal Eliminar */}
      <Modal
        isOpen={modalEliminar}
        onClose={() => establecerModalEliminar(false)}
        title={t('rrhh.branches.modal.deleteTitle')}
      >
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900 mb-4">
            <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
            {t('rrhh.branches.modal.deleteTitle')}?
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {t('rrhh.branches.modal.deleteMessage')} {' '}
            <span className="font-medium">{sucursalSeleccionada?.nombre}</span>.
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => establecerModalEliminar(false)}>
              {t('rrhh.branches.modal.cancel')}
            </Button>
            <Button variant="danger" onClick={eliminarSucursal}>
              {t('rrhh.branches.modal.delete')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SucursalesPage;
