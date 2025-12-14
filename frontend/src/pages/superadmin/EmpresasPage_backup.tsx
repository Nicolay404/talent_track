import React, { useState, useEffect } from 'react';
import { Plus, Search, MoreVertical, Edit2, Trash2, Users, Building2, Mail, Phone, MapPin, UserCog, Shield, Eye } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { serviciosAPI } from '../../services/serviciosAPI';
import { Company, User } from '../../types';

const EmpresasPage: React.FC = () => {
  const [empresas, establecerEmpresas] = useState<Company[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [busqueda, establecerBusqueda] = useState('');
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalUsuariosAbierto, establecerModalUsuariosAbierto] = useState(false);
  const [empresaSeleccionada, establecerEmpresaSeleccionada] = useState<Company | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  useEffect(() => {
    cargarEmpresas();
  }, []);

  const cargarEmpresas = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.empresas.listarEmpresas();
      establecerEmpresas(datos);
    } catch (error) {
      console.error('Error al cargar empresas:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const abrirModalCrear = () => {
    establecerEmpresaSeleccionada(null);
    establecerModoEdicion(false);
    establecerModalAbierto(true);
  };

  const abrirModalEditar = (empresa: Company) => {
    establecerEmpresaSeleccionada(empresa);
    establecerModoEdicion(true);
    establecerModalAbierto(true);
  };

  const abrirModalUsuarios = (empresa: Company) => {
    establecerEmpresaSeleccionada(empresa);
    establecerModalUsuariosAbierto(true);
  };

  const cerrarModal = () => {
    establecerModalAbierto(false);
    establecerEmpresaSeleccionada(null);
    establecerModoEdicion(false);
  };

  const cerrarModalUsuarios = () => {
    establecerModalUsuariosAbierto(false);
    establecerEmpresaSeleccionada(null);
  };

  const guardarEmpresa = async (datos: Partial<Company> & { admin_rrhh?: { email: string; password: string; username?: string } }) => {
    try {
      if (modoEdicion && empresaSeleccionada) {
        await serviciosAPI.empresas.actualizarEmpresa(empresaSeleccionada.id, datos);
      } else {
        await serviciosAPI.empresas.crearEmpresa(datos);
      }
      await cargarEmpresas();
      cerrarModal();
    } catch (error) {
      console.error('Error al guardar empresa:', error);
      throw error;
    }
  };

  const eliminarEmpresa = async (id: string) => {
    if (window.confirm('¿Está seguro de eliminar esta empresa? Esta acción no se puede deshacer.')) {
      try {
        await serviciosAPI.empresas.eliminarEmpresa(id);
        await cargarEmpresas();
      } catch (error) {
        console.error('Error al eliminar empresa:', error);
      }
    }
  };

  const empresasFiltradas = empresas.filter(
    (empresa) =>
      (empresa.name || '').toLowerCase().includes(busqueda.toLowerCase()) ||
      (empresa.ruc || '').includes(busqueda) ||
      (empresa.email || '').toLowerCase().includes(busqueda.toLowerCase())
  );

  if (cargando) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
            <p className="text-slate-500 dark:text-slate-400">Cargando empresas...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Gestión de Empresas</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Administra las empresas y su personal registrado en el sistema
          </p>
        </div>
        <Button onClick={abrirModalCrear} className="gap-2">
          <Plus size={20} /> Nueva Empresa
        </Button>
      </div>

      {/* Buscador */}
      <Card>
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <Search size={18} className="text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, RUC o email..."
            value={busqueda}
            onChange={(e) => establecerBusqueda(e.target.value)}
            className="bg-transparent border-none focus:outline-none text-sm text-slate-700 dark:text-slate-200 w-full placeholder-slate-400"
          />
        </div>
      </Card>

      {/* Lista de Empresas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {empresasFiltradas.map((empresa) => (
          <Card key={empresa.id} className="hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                {empresa.logo ? (
                  <img
                    src={empresa.logo}
                    alt={empresa.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-brand-100 dark:bg-brand-900/20 flex items-center justify-center">
                    <Building2 size={24} className="text-brand-600" />
                  </div>
                )}
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{empresa.name}</h3>
                  <p className="text-xs text-slate-500">RUC: {empresa.ruc || 'N/A'}</p>
                </div>
              </div>
              <div className="relative group">
                <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                  <MoreVertical size={16} className="text-slate-500" />
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                  <button
                    onClick={() => abrirModalEditar(empresa)}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-t-lg"
                  >
                    <Edit2 size={14} /> Editar
                  </button>
                  <button
                    onClick={() => eliminarEmpresa(empresa.id)}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-b-lg"
                  >
                    <Trash2 size={14} /> Eliminar
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <Users size={14} />
                <span>{empresa.employeesCount || 0} empleados</span>
              </div>
              {empresa.email && (
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Mail size={14} />
                  <span className="truncate">{empresa.email}</span>
                </div>
              )}
              {empresa.telefono && (
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Phone size={14} />
                  <span>{empresa.telefono}</span>
                </div>
              )}
              {empresa.direccion && (
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <MapPin size={14} />
                  <span className="truncate">{empresa.direccion}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Estado: Activo</span>
                <span>Plan: Empresarial</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {empresasFiltradas.length === 0 && (
        <Card className="text-center py-12">
          <Building2 size={48} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
            No se encontraron empresas
          </h3>
          <p className="text-slate-500 mb-4">
            {busqueda ? 'Intenta con otros términos de búsqueda' : 'Comienza agregando una nueva empresa'}
          </p>
          {!busqueda && (
            <Button onClick={abrirModalCrear} className="gap-2">
              <Plus size={20} /> Nueva Empresa
            </Button>
          )}
        </Card>
      )}

      {/* Modal de Crear/Editar */}
      <Modal
        isOpen={modalAbierto}
        onClose={cerrarModal}
        title={modoEdicion ? 'Editar Empresa' : 'Nueva Empresa'}
        size="lg"
      >
        <FormularioEmpresa
          empresa={empresaSeleccionada}
          alGuardar={guardarEmpresa}
          alCancelar={cerrarModal}
        />
      </Modal>
    </div>
  );
};

interface PropiedadesFormularioEmpresa {
  empresa: Company | null;
  alGuardar: (datos: Partial<Company>) => void;
  alCancelar: () => void;
}

const FormularioEmpresa: React.FC<PropiedadesFormularioEmpresa> = ({ empresa, alGuardar, alCancelar }) => {
  const [formulario, establecerFormulario] = useState({
    name: empresa?.name || '',
    ruc: empresa?.ruc || '',
    email: empresa?.email || '',
    telefono: empresa?.telefono || '',
    direccion: empresa?.direccion || '',
    logo: empresa?.logo || '',
  });

  const manejarCambio = (campo: string, valor: string) => {
    establecerFormulario((prev) => ({ ...prev, [campo]: valor }));
  };

  const manejarEnvio = (e: React.FormEvent) => {
    e.preventDefault();
    alGuardar(formulario);
  };

  return (
    <form onSubmit={manejarEnvio} className="space-y-4">
      <Input
        label="Nombre de la Empresa *"
        value={formulario.name}
        onChange={(e) => manejarCambio('name', e.target.value)}
        required
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="RUC" value={formulario.ruc} onChange={(e) => manejarCambio('ruc', e.target.value)} />
        <Input
          label="Email"
          type="email"
          value={formulario.email}
          onChange={(e) => manejarCambio('email', e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Teléfono"
          value={formulario.telefono}
          onChange={(e) => manejarCambio('telefono', e.target.value)}
        />
        <Input
          label="URL del Logo"
          value={formulario.logo}
          onChange={(e) => manejarCambio('logo', e.target.value)}
        />
      </div>
      <Input
        label="Dirección"
        value={formulario.direccion}
        onChange={(e) => manejarCambio('direccion', e.target.value)}
      />

      <div className="flex justify-end gap-3 mt-6">
        <Button type="button" variant="outline" onClick={alCancelar}>
          Cancelar
        </Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
};

export default EmpresasPage;
