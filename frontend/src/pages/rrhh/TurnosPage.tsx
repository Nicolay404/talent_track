import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Clock, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import { turnoService, Turno } from '../../services/turno.service';

const TurnosPage: React.FC = () => {
  const [turnos, establecerTurnos] = useState<Turno[]>([]);
  const [turnosFiltrados, establecerTurnosFiltrados] = useState<Turno[]>([]);
  const [busqueda, establecerBusqueda] = useState('');
  const [cargando, establecerCargando] = useState(true);
  const [modalAbierto, establecerModalAbierto] = useState(false);
  const [modalEliminar, establecerModalEliminar] = useState(false);
  const [turnoSeleccionado, establecerTurnoSeleccionado] = useState<Turno | null>(null);
  const [modoEdicion, establecerModoEdicion] = useState(false);

  const diasSemana = [
    { id: '1', nombre: 'Lunes' },
    { id: '2', nombre: 'Martes' },
    { id: '3', nombre: 'Miércoles' },
    { id: '4', nombre: 'Jueves' },
    { id: '5', nombre: 'Viernes' },
    { id: '6', nombre: 'Sábado' },
    { id: '0', nombre: 'Domingo' },
  ];

  const initialFormState: Turno = {
    nombre: '',
    hora_entrada: '08:00',
    hora_salida: '17:00',
    dias_semana: ['1', '2', '3', '4', '5'],
    tolerancia_minutos: 15,
    requiere_gps: false,
    requiere_foto: false,
  };

  const [formulario, establecerFormulario] = useState<Turno>(initialFormState);

  useEffect(() => {
    cargarTurnos();
  }, []);

  useEffect(() => {
    const listaTurnos = Array.isArray(turnos) ? turnos : [];
    if (busqueda) {
      const termino = busqueda.toLowerCase();
      establecerTurnosFiltrados(listaTurnos.filter(t => t.nombre.toLowerCase().includes(termino)));
    } else {
      establecerTurnosFiltrados(listaTurnos);
    }
  }, [busqueda, turnos]);

  const cargarTurnos = async () => {
    try {
      establecerCargando(true);
      const datos = await turnoService.getAll();
      establecerTurnos(Array.isArray(datos) ? datos : []);
    } catch (error) {
      toast.error('Error al cargar turnos');
    } finally {
      establecerCargando(false);
    }
  };

  const manejarAbrirModal = (turno: Turno | null = null) => {
    if (turno) {
      establecerTurnoSeleccionado(turno);
      establecerFormulario({ ...turno });
      establecerModoEdicion(true);
    } else {
      establecerTurnoSeleccionado(null);
      establecerFormulario(initialFormState);
      establecerModoEdicion(false);
    }
    establecerModalAbierto(true);
  };

  const manejarGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (modoEdicion && turnoSeleccionado?.id) {
        await turnoService.update(turnoSeleccionado.id, formulario);
        toast.success('Turno actualizado exitosamente');
      } else {
        await turnoService.create(formulario);
        toast.success('Turno creado exitosamente');
      }
      establecerModalAbierto(false);
      cargarTurnos();
    } catch (error) {
      toast.error('Error al guardar el turno');
    }
  };

  const manejarEliminar = async () => {
    if (turnoSeleccionado?.id) {
      try {
        await turnoService.delete(turnoSeleccionado.id);
        toast.success('Turno eliminado');
        establecerModalEliminar(false);
        cargarTurnos();
      } catch (error) {
        toast.error('No se pudo eliminar el turno');
      }
    }
  };

  const toggleDia = (diaId: string) => {
    const nuevosDias = formulario.dias_semana.includes(diaId)
      ? formulario.dias_semana.filter(d => d !== diaId)
      : [...formulario.dias_semana, diaId];
    establecerFormulario({ ...formulario, dias_semana: nuevosDias });
  };

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="h-6 w-6 text-brand-600" />
            Configuración de Turnos y Horarios
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            Define los horarios de entrada, salida y reglas de asistencia para tus empleados.
          </p>
        </div>
        <Button onClick={() => manejarAbrirModal()} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Nuevo Turno
        </Button>
      </div>

      <Card className="mb-6">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por nombre de turno..."
              className="pl-10"
              value={busqueda}
              onChange={(e) => establecerBusqueda(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {cargando ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {turnosFiltrados.map((turno) => (
            <Card key={turno.id} className="relative overflow-hidden group">
              <div className="flex justify-between items-start mb-4">
                <div className="h-10 w-10 bg-brand-50 dark:bg-brand-900/20 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => manejarAbrirModal(turno)} className="p-1 text-slate-400 hover:text-brand-600">
                    <Edit className="h-4 w-4" />
                  </button>
                  <button onClick={() => { establecerTurnoSeleccionado(turno); establecerModalEliminar(true); }} className="p-1 text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <h3 className="font-semibold text-lg text-slate-900 dark:text-white mb-1">{turno.nombre}</h3>
              <div className="flex items-center gap-2 text-brand-600 font-medium mb-4">
                <span>{turno.hora_entrada.substring(0, 5)}</span>
                <span className="text-slate-300">-</span>
                <span>{turno.hora_salida.substring(0, 5)}</span>
              </div>

              <div className="space-y-3">
                <div className="flex gap-1">
                  {['1', '2', '3', '4', '5', '6', '0'].map(d => (
                    <div 
                      key={d} 
                      className={`w-7 h-7 rounded flex items-center justify-center text-[10px] font-bold ${
                        turno.dias_semana.includes(d) 
                        ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400' 
                        : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                      }`}
                    >
                      {d === '0' ? 'D' : d === '1' ? 'L' : d === '2' ? 'M' : d === '3' ? 'M' : d === '4' ? 'J' : d === '5' ? 'V' : 'S'}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-600 dark:text-slate-400">
                    Tol: {turno.tolerancia_minutos} min
                  </span>
                  {turno.requiere_gps && (
                    <span className="px-2 py-1 bg-blue-50 dark:bg-blue-900/20 rounded-full text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> GPS
                    </span>
                  )}
                  {turno.requiere_foto && (
                    <span className="px-2 py-1 bg-purple-50 dark:bg-purple-900/20 rounded-full text-purple-600 dark:text-purple-400 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Foto
                    </span>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Formulario */}
      <Modal
        isOpen={modalAbierto}
        onClose={() => establecerModalAbierto(false)}
        title={modoEdicion ? 'Editar Turno' : 'Crear Nuevo Turno'}
        size="md"
      >
        <form onSubmit={manejarGuardar} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nombre del Turno</label>
            <Input
              required
              placeholder="Ej: Matutino, Nocturno, Oficina"
              value={formulario.nombre}
              onChange={(e) => establecerFormulario({ ...formulario, nombre: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Hora Entrada</label>
              <Input
                type="time"
                required
                value={formulario.hora_entrada}
                onChange={(e) => establecerFormulario({ ...formulario, hora_entrada: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Hora Salida</label>
              <Input
                type="time"
                required
                value={formulario.hora_salida}
                onChange={(e) => establecerFormulario({ ...formulario, hora_salida: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Días de la semana</label>
            <div className="flex flex-wrap gap-2">
              {diasSemana.map(dia => (
                <button
                  key={dia.id}
                  type="button"
                  onClick={() => toggleDia(dia.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    formulario.dias_semana.includes(dia.id)
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {dia.nombre}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Tolerancia (minutos)</label>
            <Input
              type="number"
              min="0"
              max="120"
              value={formulario.tolerancia_minutos}
              onChange={(e) => establecerFormulario({ ...formulario, tolerancia_minutos: parseInt(e.target.value) })}
            />
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formulario.requiere_gps}
                onChange={(e) => establecerFormulario({ ...formulario, requiere_gps: e.target.checked })}
                className="rounded text-brand-600"
              />
              <span className="text-sm">Requerir GPS para marcar</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formulario.requiere_foto}
                onChange={(e) => establecerFormulario({ ...formulario, requiere_foto: e.target.checked })}
                className="rounded text-brand-600"
              />
              <span className="text-sm">Requerir Foto para marcar</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="ghost" type="button" onClick={() => establecerModalAbierto(false)}>Cancelar</Button>
            <Button type="submit">Guardar Cambios</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Eliminar */}
      <Modal
        isOpen={modalEliminar}
        onClose={() => establecerModalEliminar(false)}
        title="Eliminar Turno"
        size="sm"
      >
        <p className="mb-6">¿Estás seguro de que deseas eliminar el turno <strong>{turnoSeleccionado?.nombre}</strong>? Esta acción no se puede deshacer.</p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => establecerModalEliminar(false)}>Cancelar</Button>
          <Button variant="danger" onClick={manejarEliminar}>Eliminar</Button>
        </div>
      </Modal>
    </div>
  );
};

export default TurnosPage;
