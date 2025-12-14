import React, { useState, useRef } from 'react';
import { User, Lock, Bell, Palette, Globe, Save, Camera, Trash2, Upload } from 'lucide-react';
import Card from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { serviciosAPI } from '../services/serviciosAPI';

const AjustesPage: React.FC = () => {
  const { usuario, actualizarUsuario } = useAuth();
  const [cargandoAvatar, setCargandoAvatar] = useState(false);
  const [previsualizacionAvatar, setPrevisualizacionAvatar] = useState<string | null>(null);
  const inputArchivoRef = useRef<HTMLInputElement>(null);
  
  const [ajustes, setAjustes] = useState({
    notificaciones_email: true,
    notificaciones_push: false,
    idioma: 'es',
    tema: 'light',
    zona_horaria: 'America/Lima',
  });

  const [password, setPassword] = useState({
    actual: '',
    nueva: '',
    confirmar: '',
  });

  const handleGuardarAjustes = () => {
    alert('Ajustes guardados exitosamente');
    console.log('Nuevos ajustes:', ajustes);
  };

  const handleCambiarPassword = () => {
    if (password.nueva !== password.confirmar) {
      alert('Las contraseñas no coinciden');
      return;
    }
    alert('Contraseña actualizada exitosamente');
    setPassword({ actual: '', nueva: '', confirmar: '' });
  };

  const handleSeleccionarAvatar = (evento: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    if (archivo) {
      // Validar tipo de archivo
      if (!archivo.type.startsWith('image/')) {
        alert('Por favor selecciona un archivo de imagen válido');
        return;
      }
      
      // Validar tamaño (máximo 5MB)
      if (archivo.size > 5 * 1024 * 1024) {
        alert('La imagen debe ser menor a 5MB');
        return;
      }

      // Crear previsualización
      const reader = new FileReader();
      reader.onloadend = () => {
        setPrevisualizacionAvatar(reader.result as string);
      };
      reader.readAsDataURL(archivo);

      // Subir avatar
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
      // Si la URL ya es completa (empieza con http), usarla directamente
      if (usuario.avatar.startsWith('http')) {
        return usuario.avatar;
      }
      // Si es una ruta relativa, construir URL completa
      return `http://127.0.0.1:8000${usuario.avatar}`;
    }
    return null;
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Ajustes de Cuenta</h2>
          <p className="text-slate-500 dark:text-slate-400">Personaliza tu experiencia en TalentTrack</p>
        </div>
      </div>

      {/* Información de la cuenta */}
      <Card title="Información de la Cuenta">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 mb-6">
          {/* Avatar con upload */}
          <div className="relative group">
            <input
              ref={inputArchivoRef}
              type="file"
              accept="image/*"
              onChange={handleSeleccionarAvatar}
              className="hidden"
            />
            
            {obtenerUrlAvatar() ? (
              <img
                src={obtenerUrlAvatar()!}
                alt="Avatar"
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-slate-200 dark:ring-slate-700 shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-white font-bold text-3xl sm:text-4xl ring-4 ring-slate-200 dark:ring-slate-700 shadow-lg">
                {usuario?.username?.charAt(0).toUpperCase()}
              </div>
            )}
            
            {/* Overlay para cambiar foto */}
            <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button
                onClick={() => inputArchivoRef.current?.click()}
                disabled={cargandoAvatar}
                className="text-white hover:scale-110 transition-transform"
                title="Cambiar foto"
              >
                <Camera size={24} />
              </button>
            </div>

            {cargandoAvatar && (
              <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          {/* Info del usuario */}
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white">
              {usuario?.username}
            </h3>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
              {usuario?.email}
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-500 mt-2">
              Roles: {usuario?.roles?.map((r: any) => r.nombre).join(', ')}
            </p>
            
            {/* Botones de acción */}
            <div className="flex flex-wrap gap-2 mt-4 justify-center sm:justify-start">
              <Button
                size="sm"
                variant="outline"
                onClick={() => inputArchivoRef.current?.click()}
                disabled={cargandoAvatar}
              >
                <Upload size={16} className="mr-1.5" />
                {obtenerUrlAvatar() ? 'Cambiar foto' : 'Subir foto'}
              </Button>
              
              {obtenerUrlAvatar() && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleEliminarAvatar}
                  disabled={cargandoAvatar}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 size={16} className="mr-1.5" />
                  Eliminar
                </Button>
              )}
            </div>
            
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
              Formatos aceptados: JPG, PNG, GIF. Tamaño máximo: 5MB
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nombre de Usuario
            </label>
            <input
              type="text"
              value={usuario?.username || ''}
              disabled
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={usuario?.email || ''}
              disabled
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </Card>

      {/* Cambiar contraseña */}
      <Card title="Cambiar Contraseña">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Contraseña Actual
            </label>
            <input
              type="password"
              value={password.actual}
              onChange={(e) => setPassword({ ...password, actual: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nueva Contraseña
              </label>
              <input
                type="password"
                value={password.nueva}
                onChange={(e) => setPassword({ ...password, nueva: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Confirmar Contraseña
              </label>
              <input
                type="password"
                value={password.confirmar}
                onChange={(e) => setPassword({ ...password, confirmar: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <Button onClick={handleCambiarPassword}>
            <Lock size={20} className="mr-2" />
            Actualizar Contraseña
          </Button>
        </div>
      </Card>

      {/* Preferencias */}
      <Card title="Preferencias">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Idioma
            </label>
            <select
              value={ajustes.idioma}
              onChange={(e) => setAjustes({ ...ajustes, idioma: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="es">Español</option>
              <option value="en">English</option>
              <option value="pt">Português</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tema
            </label>
            <select
              value={ajustes.tema}
              onChange={(e) => setAjustes({ ...ajustes, tema: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
              <option value="auto">Automático</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Zona Horaria
            </label>
            <select
              value={ajustes.zona_horaria}
              onChange={(e) => setAjustes({ ...ajustes, zona_horaria: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="America/Lima">Lima (UTC-5)</option>
              <option value="America/Mexico_City">Ciudad de México (UTC-6)</option>
              <option value="America/Bogota">Bogotá (UTC-5)</option>
              <option value="America/Buenos_Aires">Buenos Aires (UTC-3)</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Notificaciones */}
      <Card title="Notificaciones">
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <div className="flex items-center gap-3">
              <Bell className="text-brand-600" size={20} />
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Notificaciones por Email</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Recibe actualizaciones importantes por correo</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={ajustes.notificaciones_email}
                onChange={(e) => setAjustes({ ...ajustes, notificaciones_email: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <div className="flex items-center gap-3">
              <Bell className="text-brand-600" size={20} />
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Notificaciones Push</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Recibe alertas en tiempo real</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={ajustes.notificaciones_push}
                onChange={(e) => setAjustes({ ...ajustes, notificaciones_push: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
            </label>
          </div>
        </div>
      </Card>

      {/* Botón guardar */}
      <div className="flex justify-end">
        <Button onClick={handleGuardarAjustes}>
          <Save size={20} className="mr-2" />
          Guardar Cambios
        </Button>
      </div>
    </div>
  );
};

export default AjustesPage;
