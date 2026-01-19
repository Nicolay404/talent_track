import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Users, TrendingUp, Download, Filter, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import attendanceService, { AttendanceStats } from '../../services/attendance.service';
import { AttendanceRecord } from '../../types';

const AsistenciaPage: React.FC = () => {
  const [registrosAsistencia, establecerRegistrosAsistencia] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [cargando, establecerCargando] = useState(true);
  const [fechaSeleccionada, establecerFechaSeleccionada] = useState(new Date());
  const [vistaCalendario, establecerVistaCalendario] = useState<'dia' | 'semana' | 'mes'>('mes');

  useEffect(() => {
    cargarRegistrosAsistencia();
  }, [fechaSeleccionada]);

  const cargarRegistrosAsistencia = async () => {
    try {
      establecerCargando(true);
      const [datos, statsData] = await Promise.all([
        attendanceService.getAll(),
        attendanceService.getAdminStats()
      ]);
      establecerRegistrosAsistencia(datos);
      setStats(statsData);
    } catch (error) {
      console.error('Error al cargar registros de asistencia:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const calcularEstadisticas = () => {
    const hoy = new Date();
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    const registrosMes = registrosAsistencia.filter(
      (r) => new Date(r.fecha) >= inicioMes && new Date(r.fecha) <= hoy
    );

    const totalDiasTrabajo = registrosMes.length;
    const tiempoPromedio =
      registrosMes.reduce((sum, r) => {
        const entrada = new Date(`2000-01-01T${r.hora_entrada}`);
        const salida = r.hora_salida ? new Date(`2000-01-01T${r.hora_salida}`) : new Date();
        return sum + (salida.getTime() - entrada.getTime()) / (1000 * 60 * 60);
      }, 0) / (registrosMes.length || 1);

    const tardanzas = registrosMes.filter((r) => {
      const entrada = new Date(`2000-01-01T${r.hora_entrada}`);
      const horaLimite = new Date(`2000-01-01T09:00:00`); // Asumimos 9 AM como hora de entrada
      return entrada > horaLimite;
    }).length;

    return {
      totalDiasTrabajo,
      tiempoPromedio: tiempoPromedio.toFixed(1),
      tardanzas,
      puntualidad: totalDiasTrabajo > 0 ? (((totalDiasTrabajo - tardanzas) / totalDiasTrabajo) * 100).toFixed(0) : 0,
    };
  };

  const estadisticas = calcularEstadisticas();

  const exportarReporte = () => {
    const encabezados = ['Fecha', 'Empleado', 'Hora Entrada', 'Hora Salida', 'Horas Trabajadas'];
    const filas = registrosAsistencia.map((reg) => {
      const entrada = new Date(`2000-01-01T${reg.hora_entrada}`);
      const salida = reg.hora_salida ? new Date(`2000-01-01T${reg.hora_salida}`) : null;
      const horasTrabajadas = salida
        ? ((salida.getTime() - entrada.getTime()) / (1000 * 60 * 60)).toFixed(2)
        : 'En curso';

      return [
        reg.fecha,
        `Usuario ${reg.user}`, // Aquí deberías tener el nombre del usuario
        reg.hora_entrada,
        reg.hora_salida || 'N/A',
        horasTrabajadas,
      ];
    });

    const csv = [encabezados, ...filas].map((fila) => fila.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_asistencia_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const cambiarMes = (direccion: 'anterior' | 'siguiente') => {
    const nuevaFecha = new Date(fechaSeleccionada);
    if (direccion === 'anterior') {
      nuevaFecha.setMonth(nuevaFecha.getMonth() - 1);
    } else {
      nuevaFecha.setMonth(nuevaFecha.getMonth() + 1);
    }
    establecerFechaSeleccionada(nuevaFecha);
  };

  const obtenerNombreMes = () => {
    const meses = [
      'Enero',
      'Febrero',
      'Marzo',
      'Abril',
      'Mayo',
      'Junio',
      'Julio',
      'Agosto',
      'Septiembre',
      'Octubre',
      'Noviembre',
      'Diciembre',
    ];
    return `${meses[fechaSeleccionada.getMonth()]} ${fechaSeleccionada.getFullYear()}`;
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando registros de asistencia...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Control de Asistencia</h2>
          <p className="text-slate-500 dark:text-slate-400">
            Gestión y seguimiento de asistencia de empleados
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={exportarReporte}>
            <Download size={16} /> Exportar Reporte
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Días Trabajados (Eventos)</p>
              <h3 className="text-3xl font-bold">{stats?.total_eventos_mes || 0}</h3>
              <p className="text-blue-100 text-xs mt-1">Este mes</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Calendar size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Tiempo Promedio</p>
              <h3 className="text-3xl font-bold">{stats?.promedio_horas || 0}h</h3>
              <p className="text-green-100 text-xs mt-1">Por día</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Clock size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">Puntualidad</p>
              <h3 className="text-3xl font-bold">{stats?.puntualidad_pct || 0}%</h3>
              <p className="text-purple-100 text-xs mt-1">Este mes</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <TrendingUp size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm mb-1">Tardanzas</p>
              <h3 className="text-3xl font-bold">{stats?.tardanzas?.length || 0}</h3>
              <p className="text-orange-100 text-xs mt-1">Este mes</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Users size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Navegación de Calendario */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => cambiarMes('anterior')}>
              <ChevronLeft size={20} />
            </Button>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{obtenerNombreMes()}</h3>
            <Button variant="ghost" size="sm" onClick={() => cambiarMes('siguiente')}>
              <ChevronRight size={20} />
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              variant={vistaCalendario === 'dia' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerVistaCalendario('dia')}
            >
              Día
            </Button>
            <Button
              variant={vistaCalendario === 'semana' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerVistaCalendario('semana')}
            >
              Semana
            </Button>
            <Button
              variant={vistaCalendario === 'mes' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => establecerVistaCalendario('mes')}
            >
              Mes
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabla de Registros */}
      <Card title="Registros de Asistencia Recientes">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  Fecha
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  Empleado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  Hora Entrada
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  Hora Salida
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  Horas Trabajadas
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {registrosAsistencia.slice(0, 20).map((registro) => {
                const entrada = new Date(`2000-01-01T${registro.hora_entrada}`);
                const salida = registro.hora_salida ? new Date(`2000-01-01T${registro.hora_salida}`) : null;
                const horasTrabajadas = salida
                  ? ((salida.getTime() - entrada.getTime()) / (1000 * 60 * 60)).toFixed(2)
                  : null;

                const horaLimite = new Date(`2000-01-01T09:00:00`);
                const esTardanza = entrada > horaLimite;

                return (
                  <tr
                    key={registro.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      {new Date(registro.fecha).toLocaleDateString('es-EC', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      Usuario {registro.user}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      {registro.hora_entrada}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      {registro.hora_salida || <span className="text-slate-400">En curso</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                      {horasTrabajadas ? `${horasTrabajadas}h` : <span className="text-slate-400">-</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          esTardanza
                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                            : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        }`}
                      >
                        {esTardanza ? 'Tardanza' : 'Puntual'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {registrosAsistencia.length === 0 && (
            <div className="text-center py-12">
              <Clock size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <p className="text-slate-400">No hay registros de asistencia disponibles</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default AsistenciaPage;
