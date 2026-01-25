import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, MoreVertical, Edit2, Trash2, Users, Building2, Mail, Phone, MapPin, UserCog, Shield, Eye, AlertTriangle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { serviciosAPI } from '../../services/serviciosAPI';
import { Company, User } from '../../types';
import { PLAN_LIMITS, PlanKey } from '../../constants/planes';

const EmpresasPage: React.FC = () => {
  const navigate = useNavigate();
  const [empresas, establecerEmpresas] = useState<Company[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [busqueda, establecerBusqueda] = useState('');
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalUsuariosAbierto, establecerModalUsuariosAbierto] = useState(false);
  const [empresaSeleccionada, establecerEmpresaSeleccionada] = useState<Company | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);
  
  // Estado para eliminación lógica
  const [modalEliminar, setModalEliminar] = useState(false);
  const [confirmacionNombre, setConfirmacionNombre] = useState('');
  const [empresaParaEliminar, setEmpresaParaEliminar] = useState<Company | null>(null);
  const [eliminando, setEliminando] = useState(false);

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


  // Cambiar estado de empresa (suspender/activar)
  const cambiarEstadoEmpresa = async (empresa: Company) => {
    const nuevoEstado = empresa.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    const accion = nuevoEstado === 'INACTIVO' ? 'desactivar' : 'activar';
    const confirmMsg = nuevoEstado === 'INACTIVO'
      ? 'Al desactivar la empresa, todos los usuarios perderán acceso inmediato. ¿Desea continuar?'
      : '¿Está seguro de activar esta empresa y restaurar el acceso a sus usuarios?';
    if (window.confirm(confirmMsg)) {
      try {
        await serviciosAPI.empresas.cambiarEstadoEmpresa(empresa.id, nuevoEstado);
        toast.success(`Empresa ${accion === 'desactivar' ? 'desactivada' : 'activada'} correctamente.`);
        await cargarEmpresas();
      } catch (error) {
        toast.error('Error al cambiar el estado de la empresa.');
        console.error('Error al cambiar estado de empresa:', error);
      }
    }
  };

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

  const manejarEliminacion = async () => {
    if (!empresaParaEliminar || confirmacionNombre !== empresaParaEliminar.name) {
      toast.error('El nombre de la empresa no coincide.');
      return;
    }

    try {
      setEliminando(true);
      await serviciosAPI.empresas.eliminarEmpresa(empresaParaEliminar.id);
      toast.success(`Empresa ${empresaParaEliminar.name} eliminada con éxito.`);
      setModalEliminar(false);
      setConfirmacionNombre('');
      cargarEmpresas();
    } catch (e: any) {
      toast.error('Error al eliminar la empresa.');
    } finally {
      setEliminando(false);
    }
  };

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
                  <button
                    type="button"
                    onClick={() => navigate(`/superadmin/empresas/${empresa.id}`)}
                    className="font-semibold text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 transition-colors text-left"
                  >
                    {empresa.name}
                  </button>
                  <p className="text-xs text-slate-500">RUC: {empresa.ruc || 'N/A'}</p>
                </div>
              </div>
              <div className="relative group">
                <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                  <MoreVertical size={16} className="text-slate-500" />
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                  <button
                    onClick={() => navigate(`/superadmin/empresas/${empresa.id}`)}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <Building2 size={14} /> Ver Detalles
                  </button>
                  <button
                    onClick={() => abrirModalEditar(empresa)}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <Edit2 size={14} /> Editar
                  </button>
                  <button
                    onClick={() => cambiarEstadoEmpresa(empresa)}
                    className={`w-full flex items-center gap-2 px-4 py-2 text-sm ${empresa.estado === 'ACTIVO' ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20' : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'} rounded-b-lg`}
                  >
                    {empresa.estado === 'ACTIVO' ? (
                      <>
                        <Shield size={14} className="rotate-180" /> Suspender
                      </>
                    ) : (
                      <>
                        <Shield size={14} /> Activar
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setEmpresaParaEliminar(empresa);
                      setModalEliminar(true);
                      setConfirmacionNombre('');
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-b-lg border-t border-slate-100 dark:border-slate-700"
                  >
                    <Trash2 size={14} /> Eliminar Empresa
                  </button>
                </div>
              </div>
            </div>

            {/* Uso de licencia y plan de suscripción */}
            <div className="mb-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800">
              {(() => {
                const totalUsuarios = (empresa.employeesCount || 0) + (empresa.adminsCount || 0) + (empresa.managersCount || 0) + (empresa.auditorsCount || 0);
                const planKey: PlanKey = (empresa.plan as PlanKey) || 'PRUEBA';
                const planConfig = PLAN_LIMITS[planKey] || PLAN_LIMITS.PRUEBA;
                const max = planConfig.maxUsers || totalUsuarios || 1;
                const porcentaje = Math.min((totalUsuarios / max) * 100, 100);
                return (
                  <>
                    <div className="flex items-center justify-between mb-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>Uso de licencia</span>
                      <span>{totalUsuarios} / {max} usuarios</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mb-2">
                      <div
                        className={`h-2 rounded-full ${porcentaje > 90 ? 'bg-red-500' : porcentaje > 70 ? 'bg-orange-400' : 'bg-green-500'}`}
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span>Plan asignado</span>
                      <span className="font-semibold">{planConfig.label}</span>
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="space-y-2 text-sm">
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
              <div className="flex justify-between text-xs">
                <span className={`px-2 py-1 rounded-full ${
                  empresa.estado === 'activo' 
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                }`}>
                  {empresa.estado || 'Activo'}
                </span>
                <span className="text-slate-500">{empresa.pais || 'Ecuador'}</span>
              </div>
              <div className="flex justify-between text-xs mt-2">
                <span className="text-slate-400">Alta: {empresa.creada_el ? new Date(empresa.creada_el).toLocaleDateString() : 'N/D'}</span>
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
        size="xl"
        closeOnBackdropClick={false}
      >
        <FormularioEmpresa
          empresa={empresaSeleccionada}
          alGuardar={guardarEmpresa}
          alCancelar={cerrarModal}
          modoEdicion={modoEdicion}
        />
      </Modal>

      {/* Modal de Usuarios */}
      {empresaSeleccionada && (
        <Modal
          isOpen={modalUsuariosAbierto}
          onClose={cerrarModalUsuarios}
          title={`Personal de ${empresaSeleccionada.name}`}
          size="xl"
        >
          <VistaUsuariosEmpresa
            empresa={empresaSeleccionada}
            alCerrar={cerrarModalUsuarios}
            alActualizar={cargarEmpresas}
          />
        </Modal>
      )}

      {/* Modal de eliminación lógica */}
      <Modal
        isOpen={modalEliminar}
        onClose={() => !eliminando && setModalEliminar(false)}
        title="Confirmar eliminación de empresa"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-600 rounded">
            <div className="flex gap-3">
              <AlertTriangle className="text-red-600 shrink-0" size={24} />
              <div>
                <h4 className="text-red-800 dark:text-red-200 font-bold">¡Acción Crítica!</h4>
                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                  Estás a punto de dar de baja la empresa <strong>{empresaParaEliminar?.name}</strong>. 
                  Esto suspenderá la licencia, desactivará a todos sus usuarios y la ocultará del panel principal.
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400">
            Para confirmar, escribe el nombre completo de la empresa a continuación del mensaje: 
            <span className="block mt-2 font-mono text-xs bg-slate-100 dark:bg-slate-800 p-2 rounded">
              {empresaParaEliminar?.name}
            </span>
          </p>

          <Input
            value={confirmacionNombre}
            onChange={(e) => setConfirmacionNombre(e.target.value)}
            placeholder="Escribe el nombre aquí..."
            autoFocus
          />

          <div className="flex justify-end gap-3 mt-6">
            <Button
              variant="outline"
              onClick={() => setModalEliminar(false)}
              disabled={eliminando}
            >
              Cancelar
            </Button>
            <Button
              onClick={manejarEliminacion}
              disabled={eliminando || confirmacionNombre !== empresaParaEliminar?.name}
              className="bg-red-600 hover:bg-red-700 text-white border-transparent shadow-soft-red"
            >
              {eliminando ? 'Eliminando...' : 'Dar de baja definitivamente'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

interface PropiedadesFormularioEmpresa {
  empresa: Company | null;
  alGuardar: (datos: Partial<Company> & { admin_rrhh?: { email: string; password: string; username?: string } }) => void;
  alCancelar: () => void;
  modoEdicion: boolean;
}

interface Pais {
  id: number;
  nombre: string;
  codigo_iso: string;
  moneda_oficial: string;
  simbolo_moneda: string;
}

const FormularioEmpresa: React.FC<PropiedadesFormularioEmpresa> = ({ empresa, alGuardar, alCancelar, modoEdicion }) => {
  const [tabActivo, establecerTabActivo] = useState<'empresa' | 'admin'>('empresa');
  const [guardando, establecerGuardando] = useState(false);
  const [error, establecerError] = useState('');
  const [listaPaises, establecerListaPaises] = useState<Pais[]>([]);
  const [cargandoPaises, establecerCargandoPaises] = useState(true);
  
  const [formulario, establecerFormulario] = useState({
    razon_social: empresa?.name || empresa?.razon_social || '',
    nombre_comercial: empresa?.nombre_comercial || '',
    ruc_nit: (empresa as any)?.ruc_nit || (empresa as any)?.ruc || '',
    email: empresa?.email || '',
    telefono: empresa?.telefono || '',
    direccion: empresa?.direccion || '',
    pais: (empresa as any)?.pais || '',
    moneda: (empresa as any)?.moneda || 'USD',
    estado: ((empresa as any)?.estado as 'ACTIVO' | 'INACTIVO') || 'ACTIVO',
    plan: (empresa as any)?.plan || ((empresa as any)?.configuracion?.plan as string) || 'PRUEBA',
  });

  const [logoFile, setLogoFile] = useState<File | null>(null);

  // Cargar lista de países al montar el componente
  useEffect(() => {
    const cargarPaises = async () => {
      try {
        establecerCargandoPaises(true);
        const datos = await serviciosAPI.catalogos.obtenerPaises();
        establecerListaPaises(datos);
      } catch (error) {
        console.error('Error al cargar países:', error);
      } finally {
        establecerCargandoPaises(false);
      }
    };

    cargarPaises();
  }, []);

  const [adminRRHH, establecerAdminRRHH] = useState({
    email: '',
    username: '',
    password: '',
    confirmarPassword: '',
  });

  const manejarCambio = (campo: string, valor: string) => {
    establecerFormulario((prev) => ({ ...prev, [campo]: valor }));
  };

  const manejarCambioAdmin = (campo: string, valor: string) => {
    establecerAdminRRHH((prev) => ({ ...prev, [campo]: valor }));
  };

  const manejarCambioPais = (paisId: string) => {
    // Actualizar el país
    establecerFormulario((prev) => ({ ...prev, pais: paisId }));
    
    // Buscar el país seleccionado y extraer su moneda
    const paisSeleccionado = listaPaises.find(p => p.id.toString() === paisId);
    if (paisSeleccionado) {
      // Actualizar la moneda con el código oficial del país
      establecerFormulario((prev) => ({ ...prev, moneda: paisSeleccionado.moneda_oficial }));
    }
  };

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault();
    establecerError('');
    
    // Validaciones de datos de Empresa (obligatorios)
    if (!formulario.razon_social.trim()) {
      establecerError('La razón social es requerida');
      establecerTabActivo('empresa');
      return;
    }

    if (!formulario.nombre_comercial.trim()) {
      establecerError('El nombre comercial es requerido');
      establecerTabActivo('empresa');
      return;
    }

    if (!formulario.ruc_nit.trim()) {
      establecerError('El RUC/RUC-NIT es requerido');
      establecerTabActivo('empresa');
      return;
    }

    if (!formulario.pais.trim()) {
      establecerError('El país es requerido');
      establecerTabActivo('empresa');
      return;
    }

    if (!formulario.moneda.trim()) {
      establecerError('La moneda es requerida');
      establecerTabActivo('empresa');
      return;
    }

    if (!formulario.estado) {
      establecerError('El estado es requerido');
      establecerTabActivo('empresa');
      return;
    }

    // Validaciones de Admin RRHH (obligatorio al crear)
    if (!modoEdicion) {
      if (!adminRRHH.email.trim()) {
        establecerError('Debes ingresar el email del Administrador RRHH');
        establecerTabActivo('admin');
        return;
      }

      if (!adminRRHH.password) {
        establecerError('Debes ingresar la contraseña del Administrador RRHH');
        establecerTabActivo('admin');
        return;
      }

      if (adminRRHH.password.length < 8) {
        establecerError('La contraseña debe tener al menos 8 caracteres');
        establecerTabActivo('admin');
        return;
      }

      if (adminRRHH.password !== adminRRHH.confirmarPassword) {
        establecerError('Las contraseñas no coinciden');
        establecerTabActivo('admin');
        return;
      }
    }

    try {
      establecerGuardando(true);

      const datos: any = {
        ...formulario,
      };

      // Asegurar que el nombre de campo enviado sea ruc_nit
      datos.ruc_nit = formulario.ruc_nit;

      if (logoFile) {
        // Dejar que la capa de servicio decida cómo serializar el archivo
        datos.logo = logoFile;
      }

      if (!modoEdicion) {
        datos.admin_rrhh = {
          email: adminRRHH.email,
          password: adminRRHH.password,
          username: adminRRHH.username || adminRRHH.email.split('@')[0],
        };
      }

      await alGuardar(datos);
      toast.success(modoEdicion ? 'Empresa actualizada correctamente. (Auditoría registrada)' : 'Empresa creada correctamente.');
    } catch (error: any) {
      console.error('Error al guardar:', error);
      establecerError(error.response?.data?.detail || 'Error al guardar la empresa');
    } finally {
      establecerGuardando(false);
    }
  };

  return (
    <form onSubmit={manejarEnvio} className="space-y-6">
      {!modoEdicion && (
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => establecerTabActivo('empresa')}
            className={`px-4 py-2 font-medium transition-colors ${
              tabActivo === 'empresa'
                ? 'text-brand-600 border-b-2 border-brand-600'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Building2 className="inline mr-2" size={16} />
            Datos de la Empresa
          </button>
          <button
            type="button"
            onClick={() => establecerTabActivo('admin')}
            className={`px-4 py-2 font-medium transition-colors ${
              tabActivo === 'admin'
                ? 'text-brand-600 border-b-2 border-brand-600'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <UserCog className="inline mr-2" size={16} />
            Administrador RRHH
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {(modoEdicion || tabActivo === 'empresa') && (
        <div className="space-y-4">
          <Input
            label="Razón Social *"
            value={formulario.razon_social}
            onChange={(e) => manejarCambio('razon_social', e.target.value)}
            required
          />
          <Input
            label="Nombre Comercial *"
            value={formulario.nombre_comercial}
            onChange={(e) => manejarCambio('nombre_comercial', e.target.value)}
            required
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="RUC / RUC-NIT *"
              value={formulario.ruc_nit}
              onChange={(e) => manejarCambio('ruc_nit', e.target.value)}
              required
              disabled={modoEdicion}
            />
            <Input
              label="Email de Facturación / Contacto"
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
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                País *
              </label>
              <select
                value={formulario.pais}
                onChange={(e) => manejarCambioPais(e.target.value)}
                required
                disabled={cargandoPaises}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white disabled:opacity-50"
              >
                <option value="">
                  {cargandoPaises ? 'Cargando países...' : 'Selecciona un país'}
                </option>
                {listaPaises.map((pais) => (
                  <option key={pais.id} value={pais.id.toString()}>
                    {pais.nombre}
                  </option>
                ))}
              </select>
              {formulario.pais && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {listaPaises.find(p => p.id.toString() === formulario.pais)?.simbolo_moneda}{' '}
                  {listaPaises.find(p => p.id.toString() === formulario.pais)?.moneda_oficial}
                </p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Moneda *"
              value={formulario.moneda}
              onChange={(e) => manejarCambio('moneda', e.target.value)}
              required
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Estado *
              </label>
              <select
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={formulario.estado}
                onChange={(e) => manejarCambio('estado', e.target.value)}
                required
              >
                <option value="ACTIVO">ACTIVO</option>
                <option value="INACTIVO">INACTIVO</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Plan asignado
              </label>
              <select
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={formulario.plan}
                onChange={(e) => manejarCambio('plan', e.target.value)}
              >
                <option value="PRUEBA">Plan Prueba</option>
                <option value="BASICO">Plan Básico</option>
                <option value="PRO">Plan PRO</option>
                <option value="ENTERPRISE">Plan Enterprise</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Logo de la empresa
              </label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Opcional. Puedes cargar un archivo de imagen para el logo.
              </p>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Dirección
            </label>
            <textarea
              value={formulario.direccion}
              onChange={(e) => manejarCambio('direccion', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              rows={2}
            />
          </div>
        </div>
      )}

      {!modoEdicion && tabActivo === 'admin' && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <p className="text-sm text-blue-700 dark:text-blue-400">
              <strong>Opcional:</strong> Puedes crear un administrador de RRHH para esta empresa ahora, o hacerlo más tarde desde la vista de personal.
            </p>
          </div>
          <Input
            label="Email del Administrador (login)"
            type="email"
            value={adminRRHH.email}
            onChange={(e) => manejarCambioAdmin('email', e.target.value)}
            placeholder="admin@empresa.com"
          />
          <Input
            label="Nombre de Usuario (opcional)"
            value={adminRRHH.username}
            onChange={(e) => manejarCambioAdmin('username', e.target.value)}
            placeholder="Se usará el email si se deja vacío"
          />
          <Input
            label="Contraseña"
            type="password"
            value={adminRRHH.password}
            onChange={(e) => manejarCambioAdmin('password', e.target.value)}
            placeholder="Mínimo 8 caracteres"
          />
          <Input
            label="Confirmar Contraseña"
            type="password"
            value={adminRRHH.confirmarPassword}
            onChange={(e) => manejarCambioAdmin('confirmarPassword', e.target.value)}
          />
        </div>
      )}

      <div className="flex flex-col gap-2 pt-4 border-t border-slate-200 dark:border-slate-700">
        {modoEdicion && (
          <div className="p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded text-yellow-800 dark:text-yellow-300 text-xs">
            <b>Auditoría:</b> Toda modificación será registrada en el log inmutable del sistema.
          </div>
        )}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={alCancelar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando...' : modoEdicion ? 'Actualizar' : 'Crear Empresa'}
          </Button>
        </div>
      </div>
    </form>
  );
};

interface PropiedadesVistaUsuarios {
  empresa: Company;
  alCerrar: () => void;
  alActualizar: () => void;
}

const VistaUsuariosEmpresa: React.FC<PropiedadesVistaUsuarios> = ({ empresa, alCerrar, alActualizar }) => {
  const [usuarios, establecerUsuarios] = useState<User[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [mostrarFormAdmin, establecerMostrarFormAdmin] = useState(false);
  const [nuevoAdmin, establecerNuevoAdmin] = useState({ email: '', password: '', username: '' });
  const [guardando, establecerGuardando] = useState(false);

  useEffect(() => {
    cargarUsuarios();
  }, [empresa.id]);

  const cargarUsuarios = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.empresas.obtenerUsuariosEmpresa(empresa.id);
      establecerUsuarios(datos);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const crearAdmin = async () => {
    if (!nuevoAdmin.email || !nuevoAdmin.password) {
      alert('Email y contraseña son requeridos');
      return;
    }

    try {
      establecerGuardando(true);
      await serviciosAPI.empresas.crearAdminEmpresa(empresa.id, nuevoAdmin);
      await cargarUsuarios();
      await alActualizar();
      establecerMostrarFormAdmin(false);
      establecerNuevoAdmin({ email: '', password: '', username: '' });
    } catch (error: any) {
      console.error('Error al crear admin:', error);
      alert(error.response?.data?.detail || 'Error al crear administrador');
    } finally {
      establecerGuardando(false);
    }
  };

  const obtenerRolBadge = (roles: any[]) => {
    if (!roles || roles.length === 0) return null;
    
    const rol = roles[0];
    let colorClass = 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
    
    if (rol.nombre === 'superadmin') colorClass = 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
    else if (rol.nombre === 'admin_rrhh') colorClass = 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400';
    else if (rol.nombre === 'auditor') colorClass = 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
    else if (rol.nombre === 'empleado') colorClass = 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400';

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colorClass}`}>
        {rol.nombre}
      </span>
    );
  };

  if (cargando) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600 mx-auto"></div>
        <p className="text-slate-500 mt-2">Cargando personal...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-slate-600 dark:text-slate-400">
          Total de usuarios: <strong>{usuarios.length}</strong>
        </p>
        <Button onClick={() => establecerMostrarFormAdmin(!mostrarFormAdmin)} size="sm" className="gap-2">
          <Plus size={16} /> Agregar Admin RRHH
        </Button>
      </div>

      {mostrarFormAdmin && (
        <Card className="bg-slate-50 dark:bg-slate-900/50">
          <h4 className="font-semibold mb-3">Nuevo Administrador de RRHH</h4>
          <div className="space-y-3">
            <Input
              label="Email"
              type="email"
              value={nuevoAdmin.email}
              onChange={(e) => establecerNuevoAdmin({ ...nuevoAdmin, email: e.target.value })}
            />
            <Input
              label="Nombre de Usuario (opcional)"
              value={nuevoAdmin.username}
              onChange={(e) => establecerNuevoAdmin({ ...nuevoAdmin, username: e.target.value })}
            />
            <Input
              label="Contraseña"
              type="password"
              value={nuevoAdmin.password}
              onChange={(e) => establecerNuevoAdmin({ ...nuevoAdmin, password: e.target.value })}
            />
            <div className="flex gap-2">
              <Button onClick={crearAdmin} disabled={guardando} size="sm">
                {guardando ? 'Creando...' : 'Crear Admin'}
              </Button>
              <Button onClick={() => establecerMostrarFormAdmin(false)} variant="outline" size="sm">
                Cancelar
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {usuarios.length === 0 ? (
          <div className="text-center py-8">
            <Users size={48} className="mx-auto mb-2 text-slate-400" />
            <p className="text-slate-500">No hay usuarios asignados a esta empresa</p>
          </div>
        ) : (
          usuarios.map((usuario) => (
            <Card key={usuario.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {usuario.avatar ? (
                  <img src={usuario.avatar} alt={usuario.full_name} className="w-10 h-10 rounded-full" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/20 flex items-center justify-center">
                    <span className="text-brand-600 dark:text-brand-400 font-semibold">
                      {(usuario.full_name || usuario.username || usuario.email)[0].toUpperCase()}
                    </span>
                  </div>
                )}
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">
                    {usuario.full_name || usuario.username || usuario.email}
                  </p>
                  <p className="text-sm text-slate-500">{usuario.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {obtenerRolBadge(usuario.roles)}
                <span className={`text-xs px-2 py-1 rounded ${
                  usuario.estado === 'activo' 
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                }`}>
                  {usuario.estado || 'activo'}
                </span>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default EmpresasPage;
