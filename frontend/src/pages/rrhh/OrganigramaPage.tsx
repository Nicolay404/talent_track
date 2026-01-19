import React, { useState, useEffect } from 'react';
import { Users, Building2, ChevronRight, User, Mail, Phone, Briefcase } from 'lucide-react';
import Card from '../../components/ui/Card';
import { employeeService } from '../../services/employee.service';
import { branchService } from '../../services/branch.service';
import { Employee, Sucursal } from '../../types';

const OrganigramaPage: React.FC = () => {
  const [empleados, setEmpleados] = useState<Employee[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [vistaActual, setVistaActual] = useState<'arbol' | 'lista'>('arbol');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [emps, sucs] = await Promise.all([
        employeeService.getAll(),
        branchService.getAll(),
      ]);
      setEmpleados(emps);
      setSucursales(sucs);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  // Función para construir el árbol jerárquico real
  const construirArbol = () => {
    const map = new Map();
    const raices: any[] = [];

    // Primero mapear todos los empleados
    empleados.forEach(emp => {
      map.set(emp.id, {
        nombre: `${emp.nombres} ${emp.apellidos}`,
        puesto: emp.puesto_data?.nombre || 'Empleado',
        email: emp.email,
        subordinados: []
      });
    });

    // Luego asignar subordinados
    empleados.forEach(emp => {
      const nodo = map.get(emp.id);
      if (emp.manager && map.has(emp.manager)) {
        map.get(emp.manager).subordinados.push(nodo);
      } else {
        raices.push(nodo);
      }
    });

    return raices.length > 0 ? raices : [];
  };

  const organizacion = construirArbol();

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const renderEmpleadoNodo = (empleado: any, nivel: number = 0) => (
    <div key={empleado.email} className={`mt-4`}>
      <Card className="hover:shadow-lg transition-shadow">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white font-bold text-lg">
            {empleado.nombre.charAt(0)}
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-slate-900 dark:text-white">{empleado.nombre}</h4>
            <p className="text-sm text-slate-600 dark:text-slate-400">{empleado.puesto}</p>
            <div className="flex items-center gap-4 mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <Mail size={12} />
                {empleado.email}
              </span>
            </div>
          </div>
          {empleado.subordinados && empleado.subordinados.length > 0 && (
            <div className="text-brand-600 text-center">
              <Users size={20} />
              <p className="text-[10px] mt-0.5">{empleado.subordinados.length} subordinados</p>
            </div>
          )}
        </div>
      </Card>
      {empleado.subordinados && empleado.subordinados.length > 0 && (
        <div className="ml-6 border-l-2 border-slate-200 dark:border-slate-700 pl-4 py-1">
          {empleado.subordinados.map((sub: any) => renderEmpleadoNodo(sub, nivel + 1))}
        </div>
      )}
    </div>
  );

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Organigrama de la Empresa</h2>
          <p className="text-slate-500 dark:text-slate-400">Estructura organizacional basada en reportes reales</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setVistaActual('arbol')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              vistaActual === 'arbol'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            Vista Árbol
          </button>
          <button
            onClick={() => setVistaActual('lista')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              vistaActual === 'lista'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            Vista Lista
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex flex-col items-center justify-center p-6">
          <Users size={32} className="text-brand-600 mb-2" />
          <h3 className="text-2xl font-bold">{empleados.length}</h3>
          <p className="text-sm text-slate-500">Empleados Totales</p>
        </Card>
        <Card className="flex flex-col items-center justify-center p-6">
          <Building2 size={32} className="text-green-600 mb-2" />
          <h3 className="text-2xl font-bold">{sucursales.length}</h3>
          <p className="text-sm text-slate-500">Unidades/Deptos</p>
        </Card>
        <Card className="flex flex-col items-center justify-center p-6">
          <Briefcase size={32} className="text-orange-600 mb-2" />
          <h3 className="text-2xl font-bold">{new Set(empleados.map(e => e.puesto_data?.nombre)).size}</h3>
          <p className="text-sm text-slate-500">Cargos Diferentes</p>
        </Card>
      </div>

      {vistaActual === 'arbol' ? (
        <div className="max-w-4xl mx-auto pb-12">
          {organizacion.length > 0 ? (
            organizacion.map(root => renderEmpleadoNodo(root))
          ) : (
            <Card className="text-center py-12">
              <p className="text-slate-500">No se pudo construir la jerarquía. Verifique que los empleados tengan managers asignados.</p>
            </Card>
          )}
        </div>
      ) : (
        <Card className="p-0 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Empleado</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Puesto</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Email</th>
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
