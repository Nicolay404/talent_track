import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Building2, ArrowLeft, Users, Shield, Activity, Sparkles, AlertCircle, Trash2, AlertTriangle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { serviciosAPI } from '../../services/serviciosAPI';
import { CompanyDetail } from '../../types';
import { PLAN_LIMITS, PlanKey } from '../../constants/planes';

const EmpresaDetallePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [empresa, setEmpresa] = useState<CompanyDetail | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabActiva, setTabActiva] = useState<'resumen' | 'licencia' | 'administradores'>('resumen');
  const [modalPlanAbierto, setModalPlanAbierto] = useState(false);
  const [planSeleccionado, setPlanSeleccionado] = useState<PlanKey>('PRUEBA');

  // Estados para eliminación lógica
  const [modalEliminar, setModalEliminar] = useState(false);
  const [confirmacionNombre, setConfirmacionNombre] = useState('');
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    const cargarEmpresa = async () => {
      if (!id) {
        setError('Empresa no encontrada');
        setCargando(false);
        return;
      }
      try {
        setCargando(true);
        const datos = await serviciosAPI.empresas.obtenerEmpresa(id);
        if (!datos) {
          setError('No se encontraron datos para esta empresa.');
        } else {
          setEmpresa(datos as CompanyDetail);
        }
      } catch (e: any) {
        console.error('Error al cargar empresa:', e);
        setError(e?.response?.data?.detail || 'Error al cargar los datos de la empresa.');
      } finally {
        setCargando(false);
      }
    };

    cargarEmpresa();
  }, [id]);

  const manejarEliminacion = async () => {
    if (!empresa || confirmacionNombre !== empresa.razon_social) {
      toast.error('El nombre de la empresa no coincide.');
      return;
    }

    try {
      setEliminando(true);
      await serviciosAPI.empresas.eliminarEmpresa(empresa.id);
      toast.success(`Empresa ${empresa.razon_social} eliminada con éxito.`);
      setModalEliminar(false);
      navigate('/superadmin/empresas');
    } catch (e: any) {
      toast.error('Error al eliminar la empresa.');
    } finally {
      setEliminando(false);
    }
  };

  const abrirModalPlan = () => {
    if (empresa?.plan) {
      setPlanSeleccionado(empresa.plan as PlanKey);
    }
    setModalPlanAbierto(true);
  };

  const actualizarPlan = async () => {
    if (!id || !planSeleccionado) return;
    try {
      await serviciosAPI.empresas.cambiarPlan(id, planSeleccionado);
      toast.success('Plan de suscripción actualizado correctamente.');
      setModalPlanAbierto(false);
      // Recargar datos
      const datos = await serviciosAPI.empresas.obtenerEmpresa(id);
      setEmpresa(datos as CompanyDetail);
    } catch (e: any) {
      toast.error('Error al actualizar el plan.');
    }
  };

  const renderPlanBadge = () => {
    if (!empresa?.plan) return null;
    const planKey: PlanKey = (empresa.plan as PlanKey) || 'PRUEBA';
    const planConfig = PLAN_LIMITS[planKey] || PLAN_LIMITS.PRUEBA;

    const badgeClassMap: Record<string, string> = {
      amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
      sky: 'bg-sky-100 text-sky-700 dark:bg-sky-900/20 dark:text-sky-400',
      emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400',
      violet: 'bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400',
    };

    const classes = badgeClassMap[planConfig.color] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${classes}`}>
        <Shield size={12} /> {planConfig.label}
      </span>
    );
  };

  const renderContenido = () => {
    if (cargando) {
      return (
        <div className="space-y-4">
          <Card className="animate-pulse">
            <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/3 mb-3" />
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
          </Card>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((key) => (
              <Card key={key} className="animate-pulse h-24">
                <div className="h-full w-full bg-slate-200 dark:bg-slate-800 rounded" />
              </Card>
            ))}
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <Card className="text-center py-10">
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">{error}</p>
          <Button variant="outline" onClick={() => navigate('/superadmin/empresas')}>
            <ArrowLeft size={16} className="mr-2" /> Volver
          </Button>
        </Card>
      );
    }

    if (!empresa) {
      return (
        <Card className="text-center py-10">
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">No hay datos disponibles para esta empresa.</p>
          <Button variant="outline" onClick={() => navigate('/superadmin/empresas')}>
            <ArrowLeft size={16} className="mr-2" /> Volver
          </Button>
        </Card>
      );
    }

    const totalEmpleados = empresa.total_empleados ?? 0;
    const totalAdmins = empresa.total_admins ?? 0;

    const planKey: PlanKey = (empresa.plan as PlanKey) || 'PRUEBA';
    const planConfig = PLAN_LIMITS[planKey] || PLAN_LIMITS.PRUEBA;
    const maxUsers = planConfig.maxUsers;
    const porcentajeUso = Math.min(maxUsers > 0 ? (totalEmpleados / maxUsers) * 100 : 0, 100);

    return (
      <>
        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 mb-4">
          <button
            className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
              tabActiva === 'resumen'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
            onClick={() => setTabActiva('resumen')}
          >
            Resumen
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
              tabActiva === 'licencia'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
            onClick={() => setTabActiva('licencia')}
          >
            Licencia
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
              tabActiva === 'administradores'
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
            onClick={() => setTabActiva('administradores')}
          >
            Administradores
          </button>
        </div>

        {tabActiva === 'resumen' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Total empleados</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-white">{totalEmpleados}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Users size={18} className="text-brand-600" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Total administradores</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-white">{totalAdmins}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Shield size={18} className="text-purple-600" />
                </div>
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Plan actual</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{planConfig.label}</p>
                  <p className="text-xs text-slate-500 mt-1">Límite: {maxUsers} usuarios</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Activity size={18} className="text-emerald-600" />
                </div>
              </div>
            </Card>
          </div>
        )}

        {tabActiva === 'licencia' && (
          <Card>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">Uso de licencia</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{totalEmpleados} / {maxUsers} usuarios</p>
                </div>
                <div className="flex items-center gap-2">
                  {renderPlanBadge()}
                  <Button size="sm" variant="outline" onClick={abrirModalPlan} className="gap-2">
                    <Sparkles size={14} className="text-amber-500" /> Mejorar Plan
                  </Button>
                </div>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-3 rounded-full ${
                    porcentajeUso > 90 ? 'bg-red-500' : porcentajeUso > 70 ? 'bg-orange-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${porcentajeUso}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Este indicador compara el número real de empleados activos de la empresa con el límite de usuarios del plan de suscripción actual.
              </p>
              
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                  <div>
                    <h4 className="text-sm font-bold text-red-800 dark:text-red-200">Zona de Peligro</h4>
                    <p className="text-xs text-red-600 dark:text-red-300">Esta acción dará de baja el contrato y ocultará la empresa del sistema.</p>
                  </div>
                  <Button 
                    variant="outline" 
                    className="border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition-all flex items-center gap-2"
                    onClick={() => {
                      setConfirmacionNombre('');
                      setModalEliminar(true);
                    }}
                  >
                    <Trash2 size={16} /> Dar de baja contrato
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {tabActiva === 'administradores' && (
          <Card>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">Administradores de la empresa</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Estos usuarios tienen permisos avanzados de gestión sobre esta empresa.
                  </p>
                </div>
              </div>

              {(!empresa.administradores || empresa.administradores.length === 0) && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No hay administradores configurados para esta empresa.
                </p>
              )}

              {empresa.administradores && empresa.administradores.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200 dark:border-slate-700">
                        <th className="py-2 pr-4">Nombre</th>
                        <th className="py-2 pr-4">Email</th>
                        <th className="py-2 pr-4">Estado</th>
                        <th className="py-2 pr-4">Último acceso</th>
                        <th className="py-2 pr-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {empresa.administradores.map((admin) => (
                        <tr key={admin.id} className="border-b border-slate-100 dark:border-slate-800 last:border-0">
                          <td className="py-2 pr-4 text-slate-900 dark:text-white">{admin.nombre_completo}</td>
                          <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">{admin.email}</td>
                          <td className="py-2 pr-4">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                admin.estado === 'ACTIVO'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                                  : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                              }`}
                            >
                              {admin.estado}
                            </span>
                          </td>
                          <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">
                            {admin.ultimo_acceso ? new Date(admin.ultimo_acceso).toLocaleString() : 'Nunca'}
                          </td>
                          <td className="py-2 pr-4 text-right">
                            <button
                              type="button"
                              className="text-xs px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                              onClick={() => toast.info('Resetear contraseña estará disponible en una próxima iteración.')}
                            >
                              Resetear Contraseña
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Card>
        )}
      </>
    );
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/superadmin/empresas')}
            className="mr-2 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Volver a listado de empresas"
          >
            <ArrowLeft size={18} className="text-slate-600 dark:text-slate-300" />
          </button>
          {empresa?.logo ? (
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
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {empresa?.name || empresa?.razon_social || 'Detalle de Empresa'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              RUC: {empresa?.ruc || 'N/A'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {renderPlanBadge()}
        </div>
      </div>

      {renderContenido()}

      {/* Modal Cambio de Plan */}
      <Modal
        isOpen={modalPlanAbierto}
        onClose={() => setModalPlanAbierto(false)}
        title="Actualizar Plan de Suscripción"
        size="md"
      >
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg flex gap-3">
            <AlertCircle className="text-amber-600 shrink-0" size={20} />
            <p className="text-sm text-amber-800 dark:text-amber-400">
              Cambiar el plan afectará inmediatamente los límites de usuarios y funcionalidades disponibles para la empresa.
            </p>
          </div>

          <div className="space-y-3">
            {(Object.keys(PLAN_LIMITS) as PlanKey[]).map((key) => {
              const config = PLAN_LIMITS[key];
              const isSelected = planSeleccionado === key;

              return (
                <div
                  key={key}
                  onClick={() => setPlanSeleccionado(key)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-brand-600 bg-brand-50 dark:bg-brand-900/10'
                      : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900 dark:text-white">{config.label}</span>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-brand-600 bg-brand-600' : 'border-slate-300'}`}>
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Límite: {config.maxUsers === 0 ? 'Ilimitado' : `${config.maxUsers} usuarios`}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setModalPlanAbierto(false)}>
              Cancelar
            </Button>
            <Button onClick={actualizarPlan}>
              Confirmar Cambio
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal de eliminación lógica */}
      <Modal
        isOpen={modalEliminar}
        onClose={() => !eliminando && setModalEliminar(false)}
        title="Confirmar baja de contrato"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-600 rounded">
            <div className="flex gap-3">
              <AlertTriangle className="text-red-600 shrink-0" size={24} />
              <div>
                <h4 className="text-red-800 dark:text-red-200 font-bold">¡Acción Irreversible!</h4>
                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                  Estás a punto de dar de baja definitivamente a <strong>{empresa?.razon_social}</strong>. 
                  Se desactivará el acceso a todos los usuarios de esta organización.
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400">
            Para continuar, escribe la razón social exacta de la empresa:
            <span className="block mt-1 font-mono text-xs bg-slate-100 dark:bg-slate-800 p-2 rounded">
              {empresa?.razon_social}
            </span>
          </p>

          <Input
            value={confirmacionNombre}
            onChange={(e) => setConfirmacionNombre(e.target.value)}
            placeholder="Razón social de la empresa..."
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
              disabled={eliminando || confirmacionNombre !== empresa?.razon_social}
              className="bg-red-600 hover:bg-red-700 text-white border-transparent"
            >
              {eliminando ? 'Procesando baja...' : 'Confirmar baja definitiva'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EmpresaDetallePage;
