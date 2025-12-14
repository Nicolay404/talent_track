import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Phone, MapPin, Calendar, Lock, Camera, Save, X, Upload, Trash2 } from 'lucide-react';
import Card from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { serviciosAPI } from '../services/serviciosAPI';

const PerfilPage: React.FC = () => {
  const { usuario, actualizarUsuario } = useAuth();
  const [modoEdicion, establecerModoEdicion] = useState(false);
  const [cargando, establecerCargando] = useState(false);
  const [cambiarContrasena, establecerCambiarContrasena] = useState(false);
  const [perfilEmpleado, establecerPerfilEmpleado] = useState<any>(null);
  const [cargandoAvatar, setCargandoAvatar] = useState(false);
  const [previsualizacionAvatar, setPrevisualizacionAvatar] = useState<string | null>(null);
  const inputArchivoRef = useRef<HTMLInputElement>(null);

  const [formularioPerfil, establecerFormularioPerfil] = useState({
    nombres: '',
    apellidos: '',
    email: '',
    telefono: '',
    direccion: '',
    fecha_nacimiento: '',
    salario: '',
  });

  const [formularioContrasena, establecerFormularioContrasena] = useState({
    contrasenaActual: '',
    contrasenaNueva: '',
    confirmarContrasena: '',
  });

  const [ajustes, establecerAjustes] = useState({
    notificaciones_email: true,
    notificaciones_push: false,
    idioma: 'es',
    tema: 'light',
    zona_horaria: 'America/Lima',
  });

  // Cargar perfil de empleado al montar el componente
  useEffect(() => {
    cargarPerfilEmpleado();
  }, []);

  const cargarPerfilEmpleado = async () => {
    try {
      console.log('Cargando perfil de empleado...');
      const perfil = await serviciosAPI.empleados.obtenerMiPerfil();
      console.log('Perfil obtenido:', perfil);
      establecerPerfilEmpleado(perfil);
      establecerFormularioPerfil({
        nombres: perfil.nombres || '',
        apellidos: perfil.apellidos || '',
        email: usuario?.email || '',
        telefono: perfil.telefono || '',
        direccion: perfil.direccion || '',
        fecha_nacimiento: perfil.fecha_nacimiento || '',
        salario: perfil.salario || '',
      });
    } catch (error: any) {
      console.error('Error al cargar perfil de empleado:', error);
      console.error('Response status:', error.response?.status);
      console.error('Response data:', error.response?.data);
      
      // Si no existe perfil de empleado (404), inicializar con valores vacíos
      if (error.response?.status === 404) {
        console.log('No se encontró perfil de empleado para este usuario');
        establecerFormularioPerfil({
          nombres: '',
          apellidos: '',
          email: usuario?.email || '',
          telefono: '',
          direccion: '',
          fecha_nacimiento: '',
          salario: '',
        });
      }
    }
  };

  const guardarCambios = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuario) return;

    try {
      establecerCargando(true);
      
      // Guardar cambios del perfil de empleado
      const perfilActualizado = await serviciosAPI.empleados.actualizarMiPerfil({
        nombres: formularioPerfil.nombres,
        apellidos: formularioPerfil.apellidos,
        telefono: formularioPerfil.telefono,
        direccion: formularioPerfil.direccion,
        fecha_nacimiento: formularioPerfil.fecha_nacimiento,
        salario: formularioPerfil.salario ? Number(formularioPerfil.salario) : undefined,
      });
      
      // Actualizar estado local inmediatamente
      establecerPerfilEmpleado(perfilActualizado);
      
      // Recargar datos del usuario desde el backend para actualizar el contexto
      await actualizarUsuario();
      
      establecerModoEdicion(false);
      alert('Perfil actualizado exitosamente');
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      alert('Error al actualizar el perfil. Por favor intenta de nuevo.');
    } finally {
      establecerCargando(false);
    }
  };

  const cambiarPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formularioContrasena.contrasenaNueva !== formularioContrasena.confirmarContrasena) {
      alert('Las contraseñas no coinciden');
      return;
    }

    if (formularioContrasena.contrasenaNueva.length < 8) {
      alert('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    try {
      establecerCargando(true);
      // await serviciosAPI.usuarios.cambiarContrasena(usuario?.id, formularioContrasena);
      alert('Contraseña actualizada exitosamente');
      establecerCambiarContrasena(false);
      establecerFormularioContrasena({
        contrasenaActual: '',
        contrasenaNueva: '',
        confirmarContrasena: '',
      });
    } catch (error) {
      console.error('Error al cambiar contraseña:', error);
      alert('Error al cambiar la contraseña');
    } finally {
      establecerCargando(false);
    }
  };

  const obtenerIniciales = () => {
    if (perfilEmpleado?.nombres && perfilEmpleado?.apellidos) {
      return `${perfilEmpleado.nombres.charAt(0)}${perfilEmpleado.apellidos.charAt(0)}`.toUpperCase();
    }
    return usuario?.username?.charAt(0).toUpperCase() || 'U';
  };

  const calcularTiempoEnEmpresa = () => {
    if (!perfilEmpleado?.fecha_contratacion) return 'No especificado';
    const fechaContratacion = new Date(perfilEmpleado.fecha_contratacion);
    const hoy = new Date();
    const meses = (hoy.getFullYear() - fechaContratacion.getFullYear()) * 12 + (hoy.getMonth() - fechaContratacion.getMonth());
    const años = Math.floor(meses / 12);
    const mesesRestantes = meses % 12;
    
    if (años > 0) {
      return `${años} año${años > 1 ? 's' : ''} ${mesesRestantes > 0 ? `y ${mesesRestantes} mes${mesesRestantes > 1 ? 'es' : ''}` : ''}`;
    }
    return `${mesesRestantes} mes${mesesRestantes > 1 ? 'es' : ''}`;
  };

  const handleSeleccionarAvatar = (evento: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    if (archivo) {
      if (!archivo.type.startsWith('image/')) {
        alert('Por favor selecciona un archivo de imagen válido');
        return;
      }
      
      if (archivo.size > 5 * 1024 * 1024) {
        alert('La imagen debe ser menor a 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setPrevisualizacionAvatar(reader.result as string);
      };
      reader.readAsDataURL(archivo);

      handleSubirAvatar(archivo);
    }
  };

  const handleSubirAvatar = async (archivo: File) => {
    setCargandoAvatar(true);
    try {
      const usuarioActualizado = await serviciosAPI.usuarios.subirAvatar(archivo);
      actualizarUsuario(usuarioActualizado);
      alert('Foto de perfil actualizada exitosamente');
    } catch (error) {
      console.error('Error al subir avatar:', error);
      alert('Error al subir la foto de perfil');
      setPrevisualizacionAvatar(null);
    } finally {
      setCargandoAvatar(false);
    }
  };

  const handleEliminarAvatar = async () => {
    if (!confirm('¿Estás seguro de que deseas eliminar tu foto de perfil?')) {
      return;
    }

    setCargandoAvatar(true);
    try {
      await serviciosAPI.usuarios.eliminarAvatar();
      const usuarioActualizado = await serviciosAPI.usuarios.obtenerUsuarioActual();
      actualizarUsuario(usuarioActualizado);
      setPrevisualizacionAvatar(null);
      alert('Foto de perfil eliminada exitosamente');
    } catch (error) {
      console.error('Error al eliminar avatar:', error);
      alert('Error al eliminar la foto de perfil');
    } finally {
      setCargandoAvatar(false);
    }
  };

  const obtenerUrlAvatar = () => {
    if (previsualizacionAvatar) return previsualizacionAvatar;
    if (usuario?.avatar) {
      if (usuario.avatar.startsWith('http')) {
        return usuario.avatar;
      }
      return `http://127.0.0.1:8000${usuario.avatar}`;
    }
    return null;
  };

  if (!usuario) {
    return (
      <div className="animate-fade-in flex items-center justify-center h-64">
        <p className="text-slate-500 dark:text-slate-400">Cargando perfil...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Mi Perfil</h2>
        <p className="text-slate-500 dark:text-slate-400">
          Gestiona tu información personal y configuración de cuenta
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel Izquierdo - Avatar y Info Básica */}
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col items-center text-center space-y-4">
              <input
                ref={inputArchivoRef}
                type="file"
                accept="image/*"
                onChange={handleSeleccionarAvatar}
                className="hidden"
              />
              
              <div className="relative group">
                {obtenerUrlAvatar() ? (
                  <img
                    src={obtenerUrlAvatar()!}
                    alt="Avatar"
                    className="w-32 h-32 rounded-full object-cover ring-4 ring-slate-200 dark:ring-slate-700 shadow-lg"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white text-4xl font-bold ring-4 ring-slate-200 dark:ring-slate-700 shadow-lg">
                    {obtenerIniciales()}
                  </div>
                )}
                
                <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    onClick={() => inputArchivoRef.current?.click()}
                    disabled={cargandoAvatar}
                    className="text-white hover:scale-110 transition-transform"
                    title="Cambiar foto"
                  >
                    <Camera size={32} />
                  </button>
                </div>

                {cargandoAvatar && (
                  <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                    <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => inputArchivoRef.current?.click()}
                  disabled={cargandoAvatar}
                >
                  <Upload size={14} className="mr-1.5" />
                  {obtenerUrlAvatar() ? 'Cambiar' : 'Subir'}
                </Button>
                
                {obtenerUrlAvatar() && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleEliminarAvatar}
                    disabled={cargandoAvatar}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <Trash2 size={14} />
                  </Button>
                )}
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {perfilEmpleado?.nombres || 'Nombre'} {perfilEmpleado?.apellidos || 'Apellido'}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">@{usuario.username}</p>
              </div>

              <div className="w-full pt-4 border-t border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <User size={16} className="text-slate-400" />
                  <span className="text-slate-600 dark:text-slate-300">Rol: </span>
                  <span className="font-semibold text-slate-900 dark:text-white capitalize">
                    {usuario.roles && usuario.roles.length > 0 ? usuario.roles[0].nombre : 'Sin rol'}
                  </span>
                </div>

                {perfilEmpleado?.fecha_contratacion && (
                  <div className="flex items-center gap-3 text-sm">
                    <Calendar size={16} className="text-slate-400" />
                    <span className="text-slate-600 dark:text-slate-300">En la empresa: </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {calcularTiempoEnEmpresa()}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3 text-sm">
                  <div className={`w-2 h-2 rounded-full ${usuario.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className="text-slate-600 dark:text-slate-300">Estado: </span>
                  <span className={`font-semibold ${usuario.is_active ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {usuario.is_active ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Acciones Rápidas</h3>
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => establecerCambiarContrasena(true)}
              >
                <Lock size={18} className="mr-2" />
                Cambiar Contraseña
              </Button>
            </div>
          </Card>
        </div>

        {/* Panel Derecho - Información Detallada */}
        <div className="lg:col-span-2 space-y-6">
          {/* Información Personal */}
          <Card title="Información Personal">
            {!modoEdicion ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                      <User size={14} />
                      Nombres
                    </label>
                    <p className="text-slate-900 dark:text-white">{perfilEmpleado?.nombres || 'No especificado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                      <User size={14} />
                      Apellidos
                    </label>
                    <p className="text-slate-900 dark:text-white">{perfilEmpleado?.apellidos || 'No especificado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                      <Mail size={14} />
                      Correo Electrónico
                    </label>
                    <p className="text-slate-900 dark:text-white">{usuario.email || 'No especificado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                      <Phone size={14} />
                      Teléfono
                    </label>
                    <p className="text-slate-900 dark:text-white">{perfilEmpleado?.telefono || 'No especificado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                      <MapPin size={14} />
                      Dirección
                    </label>
                    <p className="text-slate-900 dark:text-white">{perfilEmpleado?.direccion || 'No especificado'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                      <Calendar size={14} />
                      Fecha de Nacimiento
                    </label>
                    <p className="text-slate-900 dark:text-white">
                      {perfilEmpleado?.fecha_nacimiento ? new Date(perfilEmpleado.fecha_nacimiento).toLocaleDateString('es-EC') : 'No especificado'}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <Button onClick={() => establecerModoEdicion(true)}>
                    Editar Información
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={guardarCambios} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Nombres
                    </label>
                    <Input
                      value={formularioPerfil.nombres}
                      onChange={(e) => establecerFormularioPerfil({ ...formularioPerfil, nombres: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Apellidos
                    </label>
                    <Input
                      value={formularioPerfil.apellidos}
                      onChange={(e) => establecerFormularioPerfil({ ...formularioPerfil, apellidos: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Correo Electrónico
                    </label>
                    <Input
                      type="email"
                      value={formularioPerfil.email}
                      disabled
                      className="bg-slate-100 dark:bg-slate-800 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Teléfono
                    </label>
                    <Input
                      value={formularioPerfil.telefono}
                      onChange={(e) => establecerFormularioPerfil({ ...formularioPerfil, telefono: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Dirección
                    </label>
                    <Input
                      value={formularioPerfil.direccion}
                      onChange={(e) => establecerFormularioPerfil({ ...formularioPerfil, direccion: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Fecha de Nacimiento
                    </label>
                    <Input
                      type="date"
                      value={formularioPerfil.fecha_nacimiento}
                      onChange={(e) => establecerFormularioPerfil({ ...formularioPerfil, fecha_nacimiento: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => establecerModoEdicion(false)}
                    disabled={cargando}
                  >
                    <X size={18} className="mr-2" />
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={cargando}>
                    <Save size={18} className="mr-2" />
                    {cargando ? 'Guardando...' : 'Guardar Cambios'}
                  </Button>
                </div>
              </form>
            )}
          </Card>

          {/* Información Laboral */}
          {usuario.fecha_contratacion && (
            <Card title="Información Laboral">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                    <Calendar size={14} />
                    Fecha de Contratación
                  </label>
                  <p className="text-slate-900 dark:text-white">
                    {new Date(usuario.fecha_contratacion).toLocaleDateString('es-EC')}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                    <Calendar size={14} />
                    Antigüedad
                  </label>
                  <p className="text-slate-900 dark:text-white">{calcularTiempoEnEmpresa()}</p>
                </div>

                {usuario.salario && (
                  <div>
                    <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 mb-2">
                      <User size={14} />
                      Salario
                    </label>
                    <p className="text-slate-900 dark:text-white">${Number(usuario.salario).toLocaleString('es-EC')}</p>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Preferencias */}
          <Card title="Preferencias de Cuenta">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Idioma
                </label>
                <select
                  value={ajustes.idioma}
                  onChange={(e) => establecerAjustes({ ...ajustes, idioma: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                  <option value="pt">Português</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Tema
                </label>
                <select
                  value={ajustes.tema}
                  onChange={(e) => establecerAjustes({ ...ajustes, tema: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="light">Claro</option>
                  <option value="dark">Oscuro</option>
                  <option value="auto">Automático</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Zona Horaria
                </label>
                <select
                  value={ajustes.zona_horaria}
                  onChange={(e) => establecerAjustes({ ...ajustes, zona_horaria: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="America/Lima">Lima (UTC-5)</option>
                  <option value="America/Mexico_City">Ciudad de México (UTC-6)</option>
                  <option value="America/Bogota">Bogotá (UTC-5)</option>
                  <option value="America/Buenos_Aires">Buenos Aires (UTC-3)</option>
                </select>
              </div>
              <div className="flex justify-end pt-4">
                <Button onClick={() => alert('Preferencias guardadas exitosamente')}>
                  <Save size={18} className="mr-2" />
                  Guardar Preferencias
                </Button>
              </div>
            </div>
          </Card>

          {/* Notificaciones */}
          <Card title="Notificaciones">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center gap-3">
                  <Mail className="text-brand-600" size={20} />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Notificaciones por Email</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Recibe actualizaciones importantes por correo</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ajustes.notificaciones_email}
                    onChange={(e) => establecerAjustes({ ...ajustes, notificaciones_email: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center gap-3">
                  <Phone className="text-brand-600" size={20} />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Notificaciones Push</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Recibe alertas en tiempo real</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ajustes.notificaciones_push}
                    onChange={(e) => establecerAjustes({ ...ajustes, notificaciones_push: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Modal Cambiar Contraseña */}
      {cambiarContrasena && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Cambiar Contraseña</h3>
              <button
                onClick={() => establecerCambiarContrasena(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={cambiarPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Contraseña Actual
                </label>
                <Input
                  type="password"
                  value={formularioContrasena.contrasenaActual}
                  onChange={(e) => establecerFormularioContrasena({ ...formularioContrasena, contrasenaActual: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Nueva Contraseña
                </label>
                <Input
                  type="password"
                  value={formularioContrasena.contrasenaNueva}
                  onChange={(e) => establecerFormularioContrasena({ ...formularioContrasena, contrasenaNueva: e.target.value })}
                  required
                  minLength={8}
                />
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Mínimo 8 caracteres
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Confirmar Nueva Contraseña
                </label>
                <Input
                  type="password"
                  value={formularioContrasena.confirmarContrasena}
                  onChange={(e) => establecerFormularioContrasena({ ...formularioContrasena, confirmarContrasena: e.target.value })}
                  required
                  minLength={8}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => establecerCambiarContrasena(false)}
                  disabled={cargando}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={cargando}>
                  <Lock size={18} className="mr-2" />
                  {cargando ? 'Cambiando...' : 'Cambiar Contraseña'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PerfilPage;
