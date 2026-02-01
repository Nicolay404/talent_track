import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { TrendingUp, Award, Target, Users, Plus } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';
import performanceService, { Evaluacion } from '../../services/performance.service';

const DesempenoPage: React.FC = () => {
  const { t } = useTranslation();
  const [empleados, setEmpleados] = useState<any[]>([]);
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([]);
  const [topPerformers, setTopPerformers] = useState<Evaluacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarModalEvaluacion, setMostrarModalEvaluacion] = useState(false);

  // Estado para el formulario de nueva evaluación
  const [nuevaEvaluacion, setNuevaEvaluacion] = useState({
    empleado_id: '',
    periodo: '2026-Q1',
    productividad: 0,
    calidad: 0,
    trabajo_equipo: 0,
    comentarios: ''
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [emps, evals, top] = await Promise.all([
        serviciosAPI.empleados.listarEmpleados(),
        performanceService.getAll(),
        performanceService.getTopPerformers(),
      ]);
      setEmpleados(emps);
      setEvaluaciones(evals);
      setTopPerformers(top);
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setCargando(false);
    }
  };

  const manejarCambioInput = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNuevaEvaluacion(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const guardarEvaluacion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Calculamos el promedio simple de los 3 criterios
      const promedio = Math.round(
        (Number(nuevaEvaluacion.productividad) +
          Number(nuevaEvaluacion.calidad) +
          Number(nuevaEvaluacion.trabajo_equipo)) / 3
      );

      // Preparamos los datos para el backend
      const payload = {
        empleado: parseInt(nuevaEvaluacion.empleado_id), // El backend espera 'empleado' (ID)
        periodo: nuevaEvaluacion.periodo,
        puntaje_general: promedio,
        comentarios: nuevaEvaluacion.comentarios,
        estado: 'COMPLETADA' // O 'BORRADOR' si prefieres
      };

      await performanceService.create(payload);

      // Limpiar y recargar
      setMostrarModalEvaluacion(false);
      setNuevaEvaluacion({
        empleado_id: '',
        periodo: '2026-Q1',
        productividad: 0,
        calidad: 0,
        trabajo_equipo: 0,
        comentarios: ''
      });
      cargarDatos(); // Recargar la lista para ver el cambio
      alert(t('rrhh.performance.modal.success'));
    } catch (error) {
      console.error('Error al guardar evaluación:', error);
      alert(t('rrhh.performance.modal.error'));
    }
  };

  const estadisticas = {
    promedio_general: evaluaciones.length > 0
      ? Math.round(evaluaciones.reduce((acc, curr) => acc + (curr.puntaje_general || 0), 0) / evaluaciones.length)
      : 0,
    empleados_evaluados: evaluaciones.filter(e => e.estado === 'COMPLETADA').length,
    evaluaciones_pendientes: evaluaciones.filter(e => e.estado === 'BORRADOR').length,
    top_performers: topPerformers.length,
  };

  const getNombreEmpleado = (id: number) => {
    const emp = empleados.find(e => e.id === id);
    return emp ? `${emp.nombres} ${emp.apellidos}` : `Empleado #${id}`;
  };

  const getDepartamentoEmpleado = (id: number) => {
    const emp = empleados.find(e => e.id === id);
    return emp?.puesto_data?.nombre || 'General';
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
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('rrhh.performance.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">{t('rrhh.performance.subtitle')}</p>
        </div>
        <Button onClick={() => setMostrarModalEvaluacion(true)}>
          <Plus size={20} className="mr-2" />
          {t('rrhh.performance.newEvaluation')}
        </Button>
      </div>

      {/* Tarjetas de estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { titulo: t('rrhh.performance.stats.avgScore'), valor: `${estadisticas.promedio_general}%`, icono: TrendingUp, color: 'from-green-500 to-green-600' },
          { titulo: t('rrhh.performance.stats.evaluated'), valor: estadisticas.empleados_evaluados, icono: Users, color: 'from-blue-500 to-blue-600' },
          { titulo: t('rrhh.performance.stats.pending'), valor: estadisticas.evaluaciones_pendientes, icono: Target, color: 'from-orange-500 to-orange-600' },
          { titulo: t('rrhh.performance.stats.topPerformers'), valor: estadisticas.top_performers, icono: Award, color: 'from-purple-500 to-purple-600' },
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
        <Card title={t('rrhh.performance.topPerformersTitle')}>
          <div className="space-y-3">
            {topPerformers.length > 0 ? (
              topPerformers.map((evaluacion, index) => (
                <div key={evaluacion.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${index === 0 ? 'bg-gradient-to-br from-yellow-500 to-yellow-600' :
                        index === 1 ? 'bg-gradient-to-br from-gray-400 to-gray-500' :
                          'bg-gradient-to-br from-orange-600 to-orange-700'
                      }`}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{getNombreEmpleado(evaluacion.empleado)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{getDepartamentoEmpleado(evaluacion.empleado)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-brand-600">{evaluacion.puntaje_general}</p>
                    <p className="text-xs text-green-600">{t('rrhh.performance.table.period')}: {evaluacion.periodo}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-slate-500">{t('rrhh.performance.table.empty')}</div>
            )}
          </div>
        </Card>

        {/* Distribución de calificaciones */}
        <Card title={t('rrhh.performance.distributionTitle')}>
          <div className="space-y-4">
            {[
              { rango: t('rrhh.performance.distribution.excellent'), cantidad: evaluaciones.filter(e => (e.puntaje_general || 0) >= 90).length, porcentaje: 0, color: 'from-green-500 to-green-600' },
              { rango: t('rrhh.performance.distribution.veryGood'), cantidad: evaluaciones.filter(e => (e.puntaje_general || 0) >= 80 && (e.puntaje_general || 0) < 90).length, porcentaje: 0, color: 'from-blue-500 to-blue-600' },
              { rango: t('rrhh.performance.distribution.good'), cantidad: evaluaciones.filter(e => (e.puntaje_general || 0) >= 70 && (e.puntaje_general || 0) < 80).length, porcentaje: 0, color: 'from-yellow-500 to-yellow-600' },
              { rango: t('rrhh.performance.distribution.regular'), cantidad: evaluaciones.filter(e => (e.puntaje_general || 0) < 70).length, porcentaje: 0, color: 'from-red-500 to-red-600' },
            ].map((dist, index) => {
              // Calculo simple de porcentaje visual para que la barra se mueva
              const total = evaluaciones.length || 1;
              const pct = Math.round((dist.cantidad / total) * 100);
              return (
                <div key={index}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-600 dark:text-slate-400">{dist.rango}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{dist.cantidad} {t('rrhh.performance.distribution.employees')} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div
                      className={`bg-gradient-to-r ${dist.color} h-2 rounded-full transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Lista de evaluaciones */}
      <Card title={t('rrhh.performance.recentEvaluations')}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('rrhh.performance.table.employee')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('rrhh.performance.table.period')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('rrhh.performance.table.score')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('rrhh.performance.table.status')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400">{t('rrhh.performance.table.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {evaluaciones.map((evaluacion) => (
                <tr key={evaluacion.id} className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                    {getNombreEmpleado(evaluacion.empleado)}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{evaluacion.periodo}</td>
                  <td className="px-4 py-3 text-sm">
                    {evaluacion.puntaje_general ? (
                      <span className="font-bold text-brand-600">{evaluacion.puntaje_general}/100</span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${evaluacion.estado === 'COMPLETADA' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                      }`}>
                      {evaluacion.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="outline">
                      {evaluacion.estado === 'COMPLETADA' ? t('rrhh.performance.table.view') : t('rrhh.performance.table.evaluate')}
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
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{t('rrhh.performance.modal.title')}</h3>
            <form className="space-y-4" onSubmit={guardarEvaluacion}>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('rrhh.performance.modal.employee')}
                </label>
                <select
                  name="empleado_id"
                  value={nuevaEvaluacion.empleado_id}
                  onChange={manejarCambioInput}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                >
                  <option value="">{t('rrhh.performance.modal.selectEmployee')}</option>
                  {empleados.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.nombres} {emp.apellidos}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('rrhh.performance.modal.period')}
                </label>
                <input
                  type="text"
                  name="periodo"
                  value={nuevaEvaluacion.periodo}
                  onChange={manejarCambioInput}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('rrhh.performance.modal.productivity')}
                  </label>
                  <input
                    type="number"
                    name="productividad"
                    min="0" max="100"
                    value={nuevaEvaluacion.productividad}
                    onChange={manejarCambioInput}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('rrhh.performance.modal.quality')}
                  </label>
                  <input
                    type="number"
                    name="calidad"
                    min="0" max="100"
                    value={nuevaEvaluacion.calidad}
                    onChange={manejarCambioInput}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('rrhh.performance.modal.teamwork')}
                  </label>
                  <input
                    type="number"
                    name="trabajo_equipo"
                    min="0" max="100"
                    value={nuevaEvaluacion.trabajo_equipo}
                    onChange={manejarCambioInput}
                    className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('rrhh.performance.modal.comments')}
                </label>
                <textarea
                  name="comentarios"
                  rows={4}
                  value={nuevaEvaluacion.comentarios}
                  onChange={manejarCambioInput}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                ></textarea>
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setMostrarModalEvaluacion(false)}>
                  {t('rrhh.performance.modal.cancel')}
                </Button>
                <Button type="submit">{t('rrhh.performance.modal.save')}</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DesempenoPage;