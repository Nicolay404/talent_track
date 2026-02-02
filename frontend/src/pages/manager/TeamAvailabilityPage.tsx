import React, { useState, useEffect } from 'react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { serviciosAPI } from '../../services/serviciosAPI';

const TeamAvailabilityPage: React.FC = () => {
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [team, setTeam] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigningTo, setAssigningTo] = useState<any | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState<string>('');

  useEffect(() => {
    cargarDatos();
  }, []);

  useEffect(() => {
    cargarDia();
  }, [date]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      // 1. Obtener mi propio perfil de empleado para saber mi ID
      const miPerfil = await serviciosAPI.empleados.obtenerMiPerfil();
      
      // 2. Cargar solo mis subordinados directos
      const equipo = await serviciosAPI.empleados.listarEmpleados({ 
        manager_id: miPerfil.id 
      });
      
      setTeam(equipo);
    } catch (e) {
      console.error('Error cargando equipo:', e);
    } finally {
      setLoading(false);
    }
  };

  const cargarDia = async () => {
    try {
      // 1. Cargar todas las solicitudes (el backend ya filtra por empresa/visibilidad)
      const todas = await serviciosAPI.solicitudes.listarSolicitudes();
      const solicitudes = (todas || []).filter((s: any) => {
        const inicio = s.fecha_inicio || s.startDate || null;
        const fin = s.fecha_fin || s.endDate || null;
        if (!inicio && !fin) return false;
        
        try {
          const f = new Date(date).setHours(0,0,0,0);
          const i = new Date(inicio).setHours(0,0,0,0);
          const fn = new Date(fin).setHours(0,0,0,0);
          return f >= i && f <= fn;
        } catch (_e) {
          return false;
        }
      });
      setLeaves(solicitudes || []);
    } catch (e) {
      console.warn('No se pudieron cargar solicitudes:', e);
      setLeaves([]);
    }

    try {
      // 2. Cargar registros de asistencia para el día seleccionado
      const registros = await serviciosAPI.asistencia.listarRegistros({ 
        fechaInicio: date, 
        fechaFin: date 
      });
      setAttendance(registros || []);
    } catch (e) {
      console.warn('No se pudo cargar asistencia:', e);
      setAttendance([]);
    }
  };

  const estaAusente = (empleadoId: any) => {
    // Comparar con el ID de empleado (que es lo que devuelve el serializer en .user)
    const id = empleadoId.toString();
    return leaves.some(l => (l.user && l.user.toString() === id) || (l.userId && l.userId.toString() === id));
  };

  const estaPresente = (empleadoId: any) => {
    // El serializer de JornadaAsistencia devuelve el ID del empleado en el campo 'user'
    const id = empleadoId.toString();
    return attendance.some(a => (a.user && a.user.toString() === id) || (a.userId && a.userId.toString() === id));
  };

  const abrirAsignar = (user: any) => {
    setAssigningTo(user);
    setTaskTitle('');
    setTaskDue(date);
  };

  const cerrarAsignar = () => setAssigningTo(null);

  const crearTarea = async () => {
    if (!assigningTo) return;
    try {
      await serviciosAPI.tareas.crearTarea({
        title: taskTitle || `Tarea para ${assigningTo.first_name || assigningTo.username || assigningTo.email}`,
        description: 'Asignada desde Disponibilidad',
        assignedTo: assigningTo.id,
        dueDate: taskDue || date,
        status: 'Pending',
        priority: 'Medium'
      });
      cerrarAsignar();
      cargarDia();
      alert('Tarea creada y asignada');
    } catch (e) {
      console.error('Error creando tarea:', e);
      alert('No se pudo crear la tarea');
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Disponibilidad del Equipo</h2>
        <p className="text-slate-500 dark:text-slate-400">Selecciona una fecha para ver ausencias, permisos y asistencia</p>
      </div>

      <Card>
        <div className="flex items-center gap-4">
          <label className="text-sm text-slate-600">Fecha:</label>
          <Input type="date" value={date} onChange={(e: any) => setDate(e.target.value)} />
          <Button variant="outline" onClick={cargarDia}>Refrescar</Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Miembros y Disponibilidad">
          <div className="space-y-2">
            {team.map((m) => (
              <div key={m.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{m.nombre_completo || m.nombres || m.email}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{m.cargo || m.department || ''}</p>
                </div>
                <div className="flex items-center gap-3">
                  {estaAusente(m.id) ? (
                    <span className="text-sm text-red-600">Ausente</span>
                  ) : estaPresente(m.id) ? (
                    <span className="text-sm text-green-600">Presente</span>
                  ) : (
                    <span className="text-sm text-slate-500">Disponible</span>
                  )}
                  <Button size="sm" onClick={() => abrirAsignar(m)}>Asignar</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Permisos y Solicitudes en curso">
          <div className="space-y-2">
            {leaves.length === 0 && <p className="text-sm text-slate-500">No hay permisos para la fecha seleccionada.</p>}
            {leaves.map((l: any) => (
              <div key={l.id || l.userId} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{l.userName || l.user || l.email || l.user_id}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{l.tipo_solicitud || l.type || l.tipo || 'Permiso'}</p>
                  </div>
                  <div className="text-sm text-slate-500">{l.fecha_inicio || l.startDate || date} → {l.fecha_fin || l.endDate || date}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Modal asignar */}
      {assigningTo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <h3 className="text-lg font-bold mb-2">Asignar tarea a {assigningTo.first_name || assigningTo.username}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-slate-600">Título</label>
                <Input value={taskTitle} onChange={(e: any) => setTaskTitle(e.target.value)} placeholder="Título de la tarea" />
              </div>
              <div>
                <label className="block text-sm text-slate-600">Fecha límite</label>
                <Input type="date" value={taskDue} onChange={(e: any) => setTaskDue(e.target.value)} />
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button variant="outline" onClick={cerrarAsignar}>Cancelar</Button>
                <Button onClick={crearTarea}>Crear y Asignar</Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default TeamAvailabilityPage;
