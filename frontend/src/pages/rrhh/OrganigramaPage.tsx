import React, { useState, useEffect } from 'react';
import { Users, Building2, ChevronRight, User, Mail, Phone, Briefcase } from 'lucide-react';
import Card from '../../components/ui/Card';
import { serviciosAPI } from '../../services/serviciosAPI';

const OrganigramaPage: React.FC = () => {
  const [empleados, setEmpleados] = useState<any[]>([]);
  const [empresas, setEmpresas] = useState<any[]>([]);
  const [vistaActual, setVistaActual] = useState<'arbol' | 'lista'>('arbol');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [emps, comps] = await Promise.all([
        serviciosAPI.empleados.listarEmpleados(),
        serviciosAPI.empresas.listarEmpresas(),
      ]);
      setEmpleados(emps);
      setEmpresas(comps);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  // Organizar empleados por jerarquía (simulado)
  const organizacion = {
    ceo: {
      nombre: 'Administrador Sistema',
      puesto: 'CEO',
      email: 'admin@talenttrack.com',
      subordinados: [
        {
          nombre: 'Elena Rodríguez',
          puesto: 'Gerente de RRHH',
          email: 'rrhh@talenttrack.com',
          subordinados: [
            { nombre: 'Carlos Ruiz', puesto: 'Especialista RRHH', email: 'empleado@talenttrack.com' },
          ],
        },
        {
          nombre: 'Miguel López',
          puesto: 'Gerente de Operaciones',
          email: 'manager@talenttrack.com',
          subordinados: [
            { nombre: 'Juan Pérez', puesto: 'Analista', email: 'juan@example.com' },
            { nombre: 'María González', puesto: 'Coordinadora', email: 'maria@example.com' },
          ],
        },
      ],
    },
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  const renderEmpleadoNodo = (empleado: any, nivel: number = 0) => (
    <div key={empleado.email} className={`ml-${nivel * 8}`}>
      <Card className="mb-4 hover:shadow-lg transition-shadow">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white font-bold text-xl">
            {empleado.nombre.charAt(0)}
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-slate-900 dark:text-white">{empleado.nombre}</h4>
            <p className="text-sm text-slate-600 dark:text-slate-400">{empleado.puesto}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <Mail size={12} />
                {empleado.email}
              </span>
            </div>
          </div>
          {empleado.subordinados && empleado.subordinados.length > 0 && (
            <div className="text-brand-600">
              <Users size={20} />
              <p className="text-xs mt-1">{empleado.subordinados.length} subordinados</p>
            </div>
          )}
        </div>
      </Card>
      {empleado.subordinados && (
        <div className="ml-8 border-l-2 border-slate-200 dark:border-slate-700 pl-4">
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
          <p className="text-slate-500 dark:text-slate-400">Estructura organizacional completa</p>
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

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: 'Total Empleados', valor: empleados.length, icono: Users, color: 'from-blue-500 to-blue-600' },
          { titulo: 'Empresas', valor: empresas.length, icono: Building2, color: 'from-green-500 to-green-600' },
          { titulo: 'Departamentos', valor: 5, icono: Briefcase, color: 'from-purple-500 to-purple-600' },
          { titulo: 'Niveles Jerárquicos', valor: 4, icono: ChevronRight, color: 'from-orange-500 to-orange-600' },
        ].map((stat, index) => {
          const Icono = stat.icono;
          return (
            <Card key={index}>
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
                <Icono size={24} className="text-white" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stat.valor}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{stat.titulo}</p>
            </Card>
          );
        })}
      </div>

      {/* Vista de organigrama */}
      {vistaActual === 'arbol' ? (
        <div className="space-y-4">
          <Card title="Estructura Organizacional">
            {renderEmpleadoNodo(organizacion.ceo)}
          </Card>
        </div>
      ) : (
        <Card title="Lista de Empleados por Departamento">
          <div className="space-y-6">
            {['Dirección', 'RRHH', 'Operaciones', 'IT', 'Finanzas'].map((departamento) => (
              <div key={departamento}>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                  <Building2 size={20} className="text-brand-600" />
                  {departamento}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {empleados.slice(0, 2).map((emp) => (
                    <div key={emp.id} className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white font-bold">
                        {emp.nombres?.charAt(0) || 'E'}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {emp.nombres} {emp.apellidos}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">{emp.puesto || 'Sin puesto'}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1">
                            <Mail size={10} />
                            {emp.usuario_email || emp.email}
                          </span>
                          {emp.telefono && (
                            <span className="flex items-center gap-1">
                              <Phone size={10} />
                              {emp.telefono}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Leyenda de colores */}
      <Card title="Leyenda">
        <div className="flex flex-wrap gap-4">
          {[
            { nivel: 'Nivel 1 - Dirección', color: 'bg-purple-500' },
            { nivel: 'Nivel 2 - Gerencia', color: 'bg-blue-500' },
            { nivel: 'Nivel 3 - Coordinación', color: 'bg-green-500' },
            { nivel: 'Nivel 4 - Operativo', color: 'bg-orange-500' },
          ].map((item) => (
            <div key={item.nivel} className="flex items-center gap-2">
              <div className={`w-4 h-4 rounded ${item.color}`}></div>
              <span className="text-sm text-slate-600 dark:text-slate-400">{item.nivel}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default OrganigramaPage;
