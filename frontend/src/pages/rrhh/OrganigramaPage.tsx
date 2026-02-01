import React, { useState, useEffect } from 'react';
import { Users, Building2, ChevronRight, User, Mail, Phone, Briefcase, Network, LayoutGrid, List } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/ui/Card';
import { employeeService } from '../../services/employee.service';
import { branchService } from '../../services/branch.service';
import organigramaService, { StructuralNode } from '../../services/organigrama.service';
import { Employee, Sucursal } from '../../types';
import StructuralOrgChart from '../../components/organization/StructuralOrgChart';

const OrganigramaPage: React.FC = () => {
  const { t } = useTranslation();
  const [empleados, setEmpleados] = useState<Employee[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [estructura, setEstructura] = useState<StructuralNode[]>([]);
  const [vistaActual, setVistaActual] = useState<'arbol' | 'lista' | 'estructural'>('estructural');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [emps, sucs, struct] = await Promise.all([
        employeeService.getAll(),
        branchService.getAll(),
        organigramaService.getStructuralTree(),
      ]);
      setEmpleados(emps);
      setSucursales(sucs);
      setEstructura(struct);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  // Función para construir el árbol jerárquico real
  const construirArbol = () => {
    const map = new Map();
    const personas: any[] = [];

    // 1. Mapear empleados a estructura de nodo
    empleados.forEach(emp => {
      const nodo = {
        id: emp.id,
        nombre: `${emp.nombres} ${emp.apellidos}`,
        puesto: emp.puesto_data?.nombre || t('common.employee'), // Use common or fallback
        email: emp.email,
        roles: emp.roles || [],
        subordinados: [],
        manager: emp.manager
      };
      map.set(emp.id, nodo);
      personas.push(nodo);
    });

    const raices: any[] = [];

    // 2. Definir Prioridad de Roles
    const getPrioridad = (roles: string[]) => {
      if (roles.includes('superadmin')) return 1;
      if (roles.includes('admin_rrhh')) return 2;
      if (roles.includes('manager')) return 3;
      return 4;
    };

    // 3. Construir jerarquía
    personas.forEach(nodo => {
      if (nodo.manager && map.has(nodo.manager)) {
        map.get(nodo.manager).subordinados.push(nodo);
      } else {
        raices.push(nodo);
      }
    });

    // 4. Ordenar raíces por importancia jerárquica (Superadmin > RRHH > Others)
    raices.sort((a, b) => getPrioridad(a.roles) - getPrioridad(b.roles));

    // 5. SMART HIERARCHY FALLBACK: Si no hay managers configurados, forzamos jerarquía por roles
    if (raices.length > 1) {
      const superAdmin = raices.find(r => r.roles.includes('superadmin'));
      const rrhh = raices.find(r => r.roles.includes('admin_rrhh') && r.id !== superAdmin?.id);

      if (superAdmin) {
        // Personas que deberían colgar del SuperAdmin (RRHH y Managers sin jefe)
        const aMoverASuper = raices.filter(r =>
          r.id !== superAdmin.id &&
          (r.roles.includes('admin_rrhh') || r.roles.includes('manager'))
        );

        aMoverASuper.forEach(nodo => {
          superAdmin.subordinados.push(nodo);
          const idx = raices.indexOf(nodo);
          if (idx > -1) raices.splice(idx, 1);
        });

        // Personas que deberían colgar de RRHH (Empleados comunes sin jefe)
        if (rrhh || (superAdmin.subordinados.length > 0)) {
          const targetNode = rrhh || superAdmin.subordinados[0];
          const aMoverARrhh = raices.filter(r => r.id !== superAdmin.id && r.id !== targetNode.id);

          aMoverARrhh.forEach(nodo => {
            targetNode.subordinados.push(nodo);
            const idx = raices.indexOf(nodo);
            if (idx > -1) raices.splice(idx, 1);
          });
        }
      }
    }

    return raices;
  };

  const organizacion = construirArbol();

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const renderEmpleadoNodo = (empleado: any, nivel: number = 0) => {
    const isSuperAdmin = empleado.roles?.includes('superadmin');
    const isRRHH = empleado.roles?.includes('admin_rrhh');

    return (
      <div key={empleado.email} className="mt-4">
        <Card className={`hover:shadow-lg transition-all duration-200 border-l-4 ${isSuperAdmin ? 'border-l-purple-600 bg-purple-50/30' :
            isRRHH ? 'border-l-brand-600 bg-brand-50/30' :
              'border-l-slate-300'
          }`}>
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm ${isSuperAdmin ? 'bg-gradient-to-br from-purple-500 to-purple-700' :
                isRRHH ? 'bg-gradient-to-br from-brand-500 to-brand-600' :
                  'bg-gradient-to-br from-slate-400 to-slate-500'
              }`}>
              {empleado.nombre.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-slate-900 dark:text-white">{empleado.nombre}</h4>
                {isSuperAdmin && (
                  <span className="px-2 py-0.5 rounded text-[10px] bg-purple-100 text-purple-700 font-bold uppercase">{t('organigram.node.superadmin')}</span>
                )}
                {isRRHH && (
                  <span className="px-2 py-0.5 rounded text-[10px] bg-brand-100 text-brand-700 font-bold uppercase">{t('organigram.node.rrhh')}</span>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{empleado.puesto}</p>
              <div className="flex items-center gap-4 mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <Mail size={12} className="text-slate-400" />
                  {empleado.email}
                </span>
              </div>
            </div>
            {empleado.subordinados && empleado.subordinados.length > 0 && (
              <div className="text-brand-600 text-right pr-2">
                <div className="flex items-center justify-end gap-1">
                  <Users size={16} />
                  <span className="text-sm font-bold">{empleado.subordinados.length}</span>
                </div>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">{t('organigram.node.reports')}</p>
              </div>
            )}
          </div>
        </Card>
        {empleado.subordinados && empleado.subordinados.length > 0 && (
          <div className="ml-8 border-l-2 border-dashed border-slate-300 dark:border-slate-700 pl-6 py-2 relative">
            <div className="absolute top-0 left-0 w-4 h-2 border-b-2 border-dashed border-slate-300 dark:border-slate-700 -ml-[2px]"></div>
            {empleado.subordinados.map((sub: any) => renderEmpleadoNodo(sub, nivel + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('organigram.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">{t('organigram.subtitle')}</p>
        </div>
        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setVistaActual('estructural')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${vistaActual === 'estructural'
                ? 'bg-white dark:bg-slate-700 text-brand-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
          >
            <LayoutGrid size={14} />
            {t('organigram.views.structural')}
          </button>
          <button
            onClick={() => setVistaActual('arbol')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${vistaActual === 'arbol'
                ? 'bg-white dark:bg-slate-700 text-brand-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
          >
            <Network size={14} />
            {t('organigram.views.hierarchy')}
          </button>
          <button
            onClick={() => setVistaActual('lista')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${vistaActual === 'lista'
                ? 'bg-white dark:bg-slate-700 text-brand-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
          >
            <List size={14} />
            {t('organigram.views.list')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex flex-col items-center justify-center p-6">
          <Users size={32} className="text-brand-600 mb-2" />
          <h3 className="text-2xl font-bold">{empleados.length}</h3>
          <p className="text-sm text-slate-500">{t('organigram.stats.totalEmployees')}</p>
        </Card>
        <Card className="flex flex-col items-center justify-center p-6">
          <Building2 size={32} className="text-green-600 mb-2" />
          <h3 className="text-2xl font-bold">{sucursales.length}</h3>
          <p className="text-sm text-slate-500">{t('organigram.stats.units')}</p>
        </Card>
        <Card className="flex flex-col items-center justify-center p-6">
          <Briefcase size={32} className="text-orange-600 mb-2" />
          <h3 className="text-2xl font-bold">{new Set(empleados.map(e => e.puesto_data?.nombre)).size}</h3>
          <p className="text-sm text-slate-500">{t('organigram.stats.positions')}</p>
        </Card>
      </div>

      {vistaActual === 'estructural' ? (
        <div className="space-y-8 pb-12">
          {estructura.length > 0 ? (
            estructura.map(node => (
              <StructuralOrgChart key={node.id} node={node} isRoot={true} />
            ))
          ) : (
            <Card className="text-center py-12">
              <p className="text-slate-500">{t('organigram.loading')}</p>
            </Card>
          )}
        </div>
      ) : vistaActual === 'arbol' ? (
        <div className="max-w-4xl mx-auto pb-12">
          {organizacion.length > 0 ? (
            organizacion.map(root => renderEmpleadoNodo(root))
          ) : (
            <Card className="text-center py-12">
              <p className="text-slate-500">{t('organigram.hierarchyFallback')}</p>
            </Card>
          )}
        </div>
      ) : (
        <Card className="p-0 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">{t('organigram.list.employee')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">{t('organigram.list.position')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">{t('organigram.list.email')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {empleados.map(emp => (
                <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-900 dark:text-white">{emp.nombres} {emp.apellidos}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-700 dark:text-slate-300">{emp.puesto_data?.nombre || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-500 dark:text-slate-400">{emp.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};

export default OrganigramaPage;
