import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, Users, TrendingUp, Download, Filter, ChevronLeft, ChevronRight, Loader2, List, Calendar as CalendarIcon } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import attendanceService, { AttendanceStats } from '../../services/attendance.service';
import { AttendanceRecord } from '../../types';

const AsistenciaPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [registrosAsistencia, establecerRegistrosAsistencia] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [cargando, establecerCargando] = useState(true);
  const [fechaSeleccionada, establecerFechaSeleccionada] = useState(new Date());
  const [vistaCalendario, establecerVistaCalendario] = useState<'lista' | 'calendario'>('lista');

  // Rango de fechas
  const [fechaInicio, setFechaInicio] = useState<string>('');
  const [fechaFin, setFechaFin] = useState<string>('');
  const [diaSeleccionado, setDiaSeleccionado] = useState<string | null>(null);

  useEffect(() => {
    cargarRegistrosAsistencia();
  }, [fechaSeleccionada, fechaInicio, fechaFin]);

  const cargarRegistrosAsistencia = async () => {
    try {
      establecerCargando(true);

      const params: any = {};
      if (fechaInicio) params.fechaInicio = fechaInicio;
      if (fechaFin) params.fechaFin = fechaFin;

      // Si no hay rango pero estamos en vista mensual, filtramos por el mes actual
      if (!fechaInicio && !fechaFin) {
        const anyo = fechaSeleccionada.getFullYear();
        const mes = (fechaSeleccionada.getMonth() + 1).toString().padStart(2, '0');
        params.fechaInicio = `${anyo}-${mes}-01`;
        // Último día del mes
        const ultimo = new Date(anyo, fechaSeleccionada.getMonth() + 1, 0).getDate();
        params.fechaFin = `${anyo}-${mes}-${ultimo}`;
      }

      const [datos, statsData] = await Promise.all([
        attendanceService.getAll(params),
        attendanceService.getAttendanceStats()
      ]);
      establecerRegistrosAsistencia(datos);
      setStats(statsData);
    } catch (error) {
      console.error('Error al cargar registros de asistencia:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const exportarReporte = () => {
    const encabezados = [
      t('rrhh.attendance.table.date'),
      t('rrhh.attendance.table.employee'),
      t('rrhh.attendance.table.checkIn'),
      t('rrhh.attendance.table.checkOut'),
      t('rrhh.attendance.table.hoursWorked')
    ];
    const filas = registrosAsistencia.map((reg) => {
      const entrada = new Date(`2000-01-01T${reg.hora_entrada}`);
      const salida = reg.hora_salida && reg.hora_salida !== 'N/A' ? new Date(`2000-01-01T${reg.hora_salida}`) : null;
      const horasTrabajadas = salida
        ? ((salida.getTime() - entrada.getTime()) / (1000 * 60 * 60)).toFixed(2)
        : t('rrhh.attendance.table.inProgress');

      return [
        reg.fecha,
        reg.empleado_nombre || `Usuario ${reg.user}`,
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
    return fechaSeleccionada.toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' });
  };

  const obtenerDiasDelMes = () => {
    const anio = fechaSeleccionada.getFullYear();
    const mes = fechaSeleccionada.getMonth();
    const primerDia = new Date(anio, mes, 1);
    const ultimoDia = new Date(anio, mes + 1, 0);
    const dias = [];

    // Ajuste para que lunes sea el primer día (0: lunes, 6: domingo) - Puede variar por locale pero mantenemos lógica visual
    let primerDiaSemana = primerDia.getDay() - 1;
    if (primerDiaSemana === -1) primerDiaSemana = 6;

    for (let i = 0; i < primerDiaSemana; i++) dias.push(null);
    for (let i = 1; i <= ultimoDia.getDate(); i++) {
      dias.push(new Date(anio, mes, i));
    }
    return dias;
  };

  const handleDayClick = (date: Date) => {
    const d = date.toISOString().split('T')[0];
    if (!fechaInicio || (fechaInicio && fechaFin)) {
      setFechaInicio(d);
      setFechaFin('');
    } else {
      if (d < fechaInicio) {
        setFechaFin(fechaInicio);
        setFechaInicio(d);
      } else {
        setFechaFin(d);
      }
    }
  };

  const resetFiltros = () => {
    setFechaInicio('');
    setFechaFin('');
    establecerFechaSeleccionada(new Date());
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">{t('rrhh.attendance.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('rrhh.attendance.title')}</h2>
          <p className="text-slate-500 dark:text-slate-400">
            {t('rrhh.attendance.subtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={exportarReporte}>
            <Download size={16} /> {t('rrhh.attendance.export')}
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">{t('rrhh.attendance.stats.daysWorked')}</p>
              <h3 className="text-3xl font-bold">{stats?.total_dias || 0}</h3>
              <p className="text-blue-100 text-xs mt-1">{t('rrhh.attendance.stats.thisMonth')}</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Calendar size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">{t('rrhh.attendance.stats.avgTime')}</p>
              <h3 className="text-3xl font-bold">{stats?.promedio_horas || 0}h</h3>
              <p className="text-green-100 text-xs mt-1">{t('rrhh.attendance.stats.perDay')}</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Clock size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm mb-1">{t('rrhh.attendance.stats.punctuality')}</p>
              <h3 className="text-3xl font-bold">{stats?.puntualidad_pct || 0}%</h3>
              <p className="text-purple-100 text-xs mt-1">{t('rrhh.attendance.stats.thisMonth')}</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <TrendingUp size={24} />
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm mb-1">{t('rrhh.attendance.stats.lateness')}</p>
              <h3 className="text-3xl font-bold">{stats?.tardanzas_count || 0}</h3>
              <p className="text-orange-100 text-xs mt-1">{t('rrhh.attendance.stats.thisMonth')}</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <Users size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Navegación y Vistas */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => cambiarMes('anterior')}>
              <ChevronLeft size={20} />
            </Button>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white w-40 text-center capitalize">
              {obtenerNombreMes()}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => cambiarMes('siguiente')}>
              <ChevronRight size={20} />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => establecerVistaCalendario('lista')}
                className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-all ${vistaCalendario === 'lista'
                    ? 'bg-white dark:bg-slate-700 text-brand-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
              >
                <List size={16} /> {t('rrhh.attendance.views.list')}
              </button>
              <button
                onClick={() => establecerVistaCalendario('calendario')}
                className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-all ${vistaCalendario === 'calendario'
                    ? 'bg-white dark:bg-slate-700 text-brand-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
              >
                <CalendarIcon size={16} /> {t('rrhh.attendance.views.calendar')}
              </button>
            </div>

            {(fechaInicio || fechaFin) && (
              <Button variant="outline" size="sm" onClick={resetFiltros} className="text-xs">
                {t('rrhh.attendance.clearFilters')}
              </Button>
            )}
          </div>
        </div>

        {fechaInicio && (
          <div className="mt-4 p-3 bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800 rounded-lg flex items-center justify-between">
            <div className="text-sm text-brand-700 dark:text-brand-300">
              <span className="font-semibold">{t('rrhh.attendance.selectedRange')}</span>{' '}
              {new Date(fechaInicio + 'T12:00:00').toLocaleDateString(i18n.language)}
              {fechaFin ? ` - ${new Date(fechaFin + 'T12:00:00').toLocaleDateString(i18n.language)}` : ` ${t('rrhh.attendance.selectEnd')}`}
            </div>
            {!fechaFin && <span className="text-xs animate-pulse text-brand-500">{t('rrhh.attendance.selectEndHint')}</span>}
          </div>
        )}
      </Card>

      {vistaCalendario === 'calendario' ? (
        <Card>
          <div className="grid grid-cols-7 gap-px bg-slate-200 dark:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((dia) => (
              <div key={dia} className="bg-slate-50 dark:bg-slate-800 py-2 text-center text-xs font-semibold text-slate-500 uppercase">
                {dia}
              </div>
            ))}
            {obtenerDiasDelMes().map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} className="bg-slate-50/50 dark:bg-slate-900/50 h-32" />;

              const dateStr = day.toISOString().split('T')[0];
              const isInRange = fechaInicio && fechaFin && dateStr >= fechaInicio && dateStr <= fechaFin;
              const isStart = dateStr === fechaInicio;
              const isEnd = dateStr === fechaFin;
              const isToday = dateStr === new Date().toISOString().split('T')[0];

              const registrosDia = registrosAsistencia.filter(r => r.fecha === dateStr);
              const tieneAsistencia = registrosDia.length > 0;

              return (
                <div
                  key={dateStr}
                  onClick={() => handleDayClick(day)}
                  className={`bg-white dark:bg-slate-900 h-32 p-2 cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-800 relative group ${isInRange ? 'bg-brand-50/30 dark:bg-brand-900/10' : ''
                    } ${isStart || isEnd ? 'ring-2 ring-inset ring-brand-500 z-10' : ''}`}
                >
                  <div className="flex justify-between items-start">
                    <span className={`text-sm font-medium ${isToday ? 'bg-brand-600 text-white w-6 h-6 flex items-center justify-center rounded-full text-[12px]' : 'text-slate-700 dark:text-slate-300'
                      }`}>
                      {day.getDate()}
                    </span>
                    {tieneAsistencia && (
                      <span className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 text-[10px] px-1.5 py-0.5 rounded-md font-bold">
                        {registrosDia.length} {t('rrhh.attendance.calendar.records')}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 space-y-1 overflow-y-auto max-h-20 scrollbar-hide">
                    {registrosDia.slice(0, 3).map((reg, rIdx) => (
                      <div key={rIdx} className="text-[10px] truncate bg-slate-100 dark:bg-slate-800 p-1 rounded border-l-2 border-brand-500">
                        {reg.empleado_nombre?.split(' ')[0]}: {reg.hora_entrada}
                      </div>
                    ))}
                    {registrosDia.length > 3 && (
                      <div className="text-[9px] text-center text-slate-400">
                        + {registrosDia.length - 3} {t('rrhh.attendance.calendar.more')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        /* Tabla de Registros (Vista Lista) */
        <Card title={fechaInicio ? t('rrhh.attendance.table.titleRange') : t('rrhh.attendance.table.titleList')}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-800/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    {t('rrhh.attendance.table.date')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    {t('rrhh.attendance.table.employee')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    {t('rrhh.attendance.table.checkIn')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    {t('rrhh.attendance.table.checkOut')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    {t('rrhh.attendance.table.hoursWorked')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    {t('rrhh.attendance.table.status')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {registrosAsistencia.map((registro) => {
                  const entrada = new Date(`2000-01-01T${registro.hora_entrada}`);
                  const salida = registro.hora_salida && registro.hora_salida !== 'N/A' ? new Date(`2000-01-01T${registro.hora_salida}`) : null;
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
                        {new Date(registro.fecha + 'T12:00:00').toLocaleDateString(i18n.language, {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                        <div className="font-medium">
                          {registro.empleado_nombre || `Usuario ${registro.user}`}
                        </div>
                        <div className="text-xs text-slate-500">{registro.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                        {registro.hora_entrada}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                        {registro.hora_salida && registro.hora_salida !== 'N/A' ? registro.hora_salida : <span className="text-slate-400">{t('rrhh.attendance.table.inProgress')}</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-white">
                        {horasTrabajadas ? `${horasTrabajadas}h` : <span className="text-slate-400">-</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${esTardanza
                              ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                              : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            }`}
                        >
                          {esTardanza ? t('rrhh.attendance.table.late') : t('rrhh.attendance.table.punctual')}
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
                <p className="text-slate-400">{t('rrhh.attendance.table.noRecords')}</p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default AsistenciaPage;
