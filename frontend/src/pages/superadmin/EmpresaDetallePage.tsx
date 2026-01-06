import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Building2, ArrowLeft, Users, Shield, Activity } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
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

  const iniciarSesionComo = () => {
    if (!empresa) return;
    toast.info(`Iniciar sesión como admin de ${empresa.name || empresa.razon_social} estará disponible en una próxima iteración (impersonación segura).`);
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
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">Uso de licencia</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{totalEmpleados} / {maxUsers} usuarios</p>
                </div>
                {renderPlanBadge()}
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
          <Button variant="outline" onClick={iniciarSesionComo} className="gap-2">
            <Shield size={16} /> Iniciar sesión como
          </Button>
        </div>
      </div>

      {renderContenido()}
    </div>
  );
};

export default EmpresaDetallePage;
