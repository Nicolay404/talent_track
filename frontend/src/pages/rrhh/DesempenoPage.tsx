import React, { useState, useEffect } from 'react';
import { TrendingUp, Award, Target, Users, BarChart2, Plus } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';

const DesempenoPage: React.FC = () => {
  const [empleados, setEmpleados] = useState<any[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarModalEvaluacion, setMostrarModalEvaluacion] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [emps] = await Promise.all([
        serviciosAPI.empleados.listarEmpleados(),
      ]);
      setEmpleados(emps);
      // Simular evaluaciones
      setEvaluaciones([
        { id: 1, empleado_id: 1, periodo: '2025-Q1', puntaje: 92, estado: 'completada' },
        { id: 2, empleado_id: 2, periodo: '2025-Q1', puntaje: 88, estado: 'completada' },
        { id: 3, empleado_id: 3, periodo: '2025-Q1', puntaje: null, estado: 'pendiente' },
      ]);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const estadisticas = {
    promedio_general: 90,
    empleados_evaluados: evaluaciones.filter(e => e.estado === 'completada').length,
    evaluaciones_pendientes: evaluaciones.filter(e => e.estado === 'pendiente').length,
    top_performers: 5,
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Gestión de Desempeño</h2>
          <p className="text-slate-500 dark:text-slate-400">Evaluaciones y métricas del equipo</p>
        </div>
        <Button onClick={() => setMostrarModalEvaluacion(true)}>
          <Plus size={20} className="mr-2" />
          Nueva Evaluación
        </Button>
      </div>

      {/* Tarjetas de estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: 'Promedio General', valor: `${estadisticas.promedio_general}%`, icono: TrendingUp, color: 'from-green-500 to-green-600' },
          { titulo: 'Evaluados', valor: estadisticas.empleados_evaluados, icono: Users, color: 'from-blue-500 to-blue-600' },
          { titulo: 'Pendientes', valor: estadisticas.evaluaciones_pendientes, icono: Target, color: 'from-orange-500 to-orange-600' },
          { titulo: 'Top Performers', valor: estadisticas.top_performers, icono: Award, color: 'from-purple-500 to-purple-600' },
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rankings */}
        <Card title="Top Performers del Mes">
          <div className="space-y-3">
            {[
              { nombre: 'Elena Rodríguez', puntaje: 95, departamento: 'RRHH', mejora: '+5%' },
              { nombre: 'Miguel López', puntaje: 92, departamento: 'Ventas', mejora: '+3%' },
              { nombre: 'Carlos Ruiz', puntaje: 88, departamento: 'IT', mejora: '+2%' },
            ].map((emp, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
                    index === 0 ? 'bg-gradient-to-br from-yellow-500 to-yellow-600' :
                    index === 1 ? 'bg-gradient-to-br from-gray-400 to-gray-500' :
                    'bg-gradient-to-br from-orange-600 to-orange-700'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{emp.nombre}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{emp.departamento}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-brand-600">{emp.puntaje}</p>
                  <p className="text-xs text-green-600">{emp.mejora}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Distribución de calificaciones */}
        <Card title="Distribución de Calificaciones">
          <div className="space-y-4">
            {[
              { rango: 'Excelente (90-100)', cantidad: 8, porcentaje: 40, color: 'from-green-500 to-green-600' },
              { rango: 'Muy Bueno (80-89)', cantidad: 7, porcentaje: 35, color: 'from-blue-500 to-blue-600' },
              { rango: 'Bueno (70-79)', cantidad: 4, porcentaje: 20, color: 'from-yellow-500 to-yellow-600' },
              { rango: 'Regular (<70)', cantidad: 1, porcentaje: 5, color: 'from-red-500 to-red-600' },
            ].map((dist, index) => (
              <div key={index}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-600 dark:text-slate-400">{dist.rango}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{dist.cantidad} empleados ({dist.porcentaje}%)</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                  <div 
                    className={`bg-gradient-to-r ${dist.color} h-2 rounded-full transition-all duration-300`}
                    style={{ width: `${dist.porcentaje}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Lista de evaluaciones */}
      <Card title="Evaluaciones Recientes">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Empleado</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Periodo</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Puntaje</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Estado</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {evaluaciones.map((evaluacion) => (
                <tr key={evaluacion.id} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                    Empleado #{evaluacion.empleado_id}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{evaluacion.periodo}</td>
                  <td className="px-4 py-3 text-sm">
                    {evaluacion.puntaje ? (
                      <span className="font-bold text-brand-600">{evaluacion.puntaje}/100</span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      evaluacion.estado === 'completada' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                    }`}>
                      {evaluacion.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="outline">
                      {evaluacion.estado === 'completada' ? 'Ver' : 'Evaluar'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal de nueva evaluación */}
      {mostrarModalEvaluacion && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Nueva Evaluación de Desempeño</h3>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Empleado
                </label>
                <select className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white">
                  {empleados.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.nombres} {emp.apellidos}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Periodo
                </label>
                <input
                  type="text"
                  defaultValue="2025-Q1"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Productividad (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Calidad (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Trabajo en equipo (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Comentarios
                </label>
                <textarea
                  rows={4}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                ></textarea>
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setMostrarModalEvaluacion(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Guardar Evaluación</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DesempenoPage;
