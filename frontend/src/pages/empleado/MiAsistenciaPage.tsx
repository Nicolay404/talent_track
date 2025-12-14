import React, { useState, useEffect } from 'react';
import { Clock, Calendar, TrendingUp, MapPin, CheckCircle, AlertCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { serviciosAPI } from '../../services/serviciosAPI';
import { useAuth } from '../../hooks/useAuth';
import { AttendanceRecord } from '../../types';

const MiAsistenciaPage: React.FC = () => {
  const { usuario } = useAuth();
  const [registros, establecerRegistros] = useState<AttendanceRecord[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [mes, establecerMes] = useState(new Date());

  useEffect(() => {
    if (usuario) {
      cargarRegistros();
    }
  }, [usuario, mes]);

  const cargarRegistros = async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.asistencia.listarRegistros({ usuarioId: usuario?.id });
      // Filtrar por mes actual
      const registrosMes = datos.filter(r => {
        const fechaRegistro = new Date(r.fecha);
        return fechaRegistro.getMonth() === mes.getMonth() && 
               fechaRegistro.getFullYear() === mes.getFullYear();
      });
      establecerRegistros(registrosMes);
    } catch (error) {
      console.error('Error al cargar registros:', error);
    } finally {
      establecerCargando(false);
    }
  };

  const calcularEstadisticas = () => {
    const diasTrabajados = registros.length;
    
    const totalHoras = registros.reduce((sum, r) => {
      if (r.hora_entrada && r.hora_salida) {
        const entrada = new Date(`2000-01-01T${r.hora_entrada}`);
        const salida = new Date(`2000-01-01T${r.hora_salida}`);
        return sum + (salida.getTime() - entrada.getTime()) / (1000 * 60 * 60);
      }
      return sum;
    }, 0);

    const tardanzas = registros.filter(r => {
      if (!r.hora_entrada) return false;
      const entrada = new Date(`2000-01-01T${r.hora_entrada}`);
      const horaLimite = new Date(`2000-01-01T09:00:00`);
      return entrada > horaLimite;
    }).length;

    return {
      diasTrabajados,
      horasPromedio: diasTrabajados > 0 ? (totalHoras / diasTrabajados).toFixed(1) : '0',
      tardanzas,
      puntualidad: diasTrabajados > 0 ? (((diasTrabajados - tardanzas) / diasTrabajados) * 100).toFixed(0) : '100',
    };
  };

  const estadisticas = calcularEstadisticas();

  const cambiarMes = (direccion: 'anterior' | 'siguiente') => {
    const nuevaFecha = new Date(mes);
    if (direccion === 'anterior') {
      nuevaFecha.setMonth(nuevaFecha.getMonth() - 1);
    } else {
      nuevaFecha.setMonth(nuevaFecha.getMonth() + 1);
    }
    establecerMes(nuevaFecha);
  };

  const obtenerNombreMes = () => {
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${meses[mes.getMonth()]} ${mes.getFullYear()}`;
  };

  if (cargando) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto mb-4"></div>
          <p className="text-slate-500 dark:text-slate-400">Cargando asistencia...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mi Asistencia</h2>
        <p className="text-slate-500 dark:text-slate-400">
          Revisa tu historial de asistencia y puntualidad
        </p>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Días Trabajados</p>
              <h3 className="text-3xl font-bold">{estadisticas.diasTrabajados}</h3>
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
              <p className="text-green-100 text-sm mb-1">Horas Promedio</p>
              <h3 className="text-3xl font-bold">{estadisticas.horasPromedio}h</h3>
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
              <h3 className="text-3xl font-bold">{estadisticas.puntualidad}%</h3>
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
              <h3 className="text-3xl font-bold">{estadisticas.tardanzas}</h3>
              <p className="text-orange-100 text-xs mt-1">Este mes</p>
            </div>
            <div className="p-3 bg-white/20 rounded-lg">
              <AlertCircle size={24} />
            </div>
          </div>
        </Card>
      </div>

      {/* Navegación de Mes */}
      <Card>
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={() => cambiarMes('anterior')}>
            ← Anterior
          </Button>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{obtenerNombreMes()}</h3>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => cambiarMes('siguiente')}
            disabled={mes.getMonth() >= new Date().getMonth() && mes.getFullYear() >= new Date().getFullYear()}
          >
            Siguiente →
          </Button>
        </div>
      </Card>

      {/* Historial de Registros */}
      <Card title="Historial de Asistencia">
        <div className="space-y-3">
          {registros.map((registro) => {
            const entrada = registro.hora_entrada ? new Date(`2000-01-01T${registro.hora_entrada}`) : null;
            const salida = registro.hora_salida ? new Date(`2000-01-01T${registro.hora_salida}`) : null;
            const horasTrabajadas = entrada && salida
              ? ((salida.getTime() - entrada.getTime()) / (1000 * 60 * 60)).toFixed(2)
              : null;

            const horaLimite = new Date(`2000-01-01T09:00:00`);
            const esTardanza = entrada && entrada > horaLimite;

            return (
              <div
                key={registro.id}
                className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg hover:shadow-sm transition-shadow"
              >
                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-center">
                    <span className="text-2xl font-bold text-slate-900 dark:text-white">
                      {new Date(registro.fecha).getDate()}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(registro.fecha).toLocaleDateString('es-EC', { weekday: 'short' })}
                    </span>
                  </div>

                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock size={14} className="text-slate-400" />
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        Entrada: {registro.hora_entrada || 'No registrada'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-slate-400" />
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        Salida: {registro.hora_salida || 'No registrada'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {horasTrabajadas && (
                    <div className="text-right">
                      <p className="text-sm text-slate-500 dark:text-slate-400">Horas trabajadas</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-white">{horasTrabajadas}h</p>
                    </div>
                  )}

                  <span
                    className={`px-3 py-1 text-xs rounded-full ${
                      esTardanza
                        ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
                        : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                    }`}
                  >
                    {esTardanza ? 'Tardanza' : 'Puntual'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {registros.length === 0 && (
          <div className="text-center py-12">
            <Calendar size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-400">No hay registros de asistencia para este mes</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default MiAsistenciaPage;
