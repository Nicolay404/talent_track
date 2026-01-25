import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User, Mail, Phone, MapPin, Save, Camera, Loader2 } from 'lucide-react';
import Card from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { serviciosAPI } from '../services/serviciosAPI';
import { useAuth } from '../hooks/useAuth';

const PerfilPage: React.FC = () => {
  const { usuario: authUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [cargando, establecerCargando] = useState(false);
  const [guardando, establecerGuardando] = useState(false);
  const [subiendoFoto, establecerSubiendoFoto] = useState(false);
  
  // Estado del formulario (Incluimos avatar)
  const [form, setForm] = useState({
    id: '',
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    telefono: '',
    direccion: '',
    rol: '',
    avatar: '' as string | null, // Url de la imagen
    mfa_habilitado: false
  });

  const cargarPerfil = useCallback(async () => {
    try {
      establecerCargando(true);
      const datos = await serviciosAPI.usuarios.obtenerUsuarioActual();

      setForm({
        id: datos.id,
        username: datos.username || '',
        email: datos.email || '',
        first_name: datos.first_name || '',
        last_name: datos.last_name || '',
        telefono: datos.telefono || '',
        direccion: datos.direccion || '',
        rol: datos.roles?.[0]?.nombre || 'Sin Rol',
        avatar: datos.avatar || null,
        mfa_habilitado: datos.mfa_habilitado || false
      });

    } catch (error) {
      // Error silencioso para confiabilidad
    } finally {
      establecerCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPerfil();
  }, [cargarPerfil]);

  // --- LÓGICA DE FOTO DE PERFIL ---
  const alHacerClicEnFoto = () => {
    fileInputRef.current?.click();
  };

  const alSeleccionarArchivo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;

    try {
      establecerSubiendoFoto(true);
      
      // Llamamos al servicio de subir avatar
      const usuarioActualizado = await serviciosAPI.usuarios.subirAvatar(archivo);
      
      // Le decimos: "Si es undefined, usa null"
      setForm(prev => ({ ...prev, avatar: usuarioActualizado.avatar || null }));
      alert('¡Foto de perfil actualizada!');

    } catch (error) {
      alert('Error al subir la imagen. Intenta con una más pequeña (Max 2MB).');
    } finally {
      establecerSubiendoFoto(false);
    }
  };
  // -------------------------------

  const manejarGuardar = async (e: React.FormEvent) => {
    e.preventDefault();
    establecerGuardando(true);

    try {
      const datosAEnviar = {
        first_name: form.first_name,
        last_name: form.last_name,
        username: form.username,
        telefono: form.telefono,
        direccion: form.direccion,
        mfa_habilitado: form.mfa_habilitado,
      };

      await serviciosAPI.usuarios.actualizarPerfil(datosAEnviar);
      alert('¡Información actualizada correctamente!');

    } catch (error: any) {
      alert('Error al guardar los cambios.');
    } finally {
      establecerGuardando(false);
    }
  };

  if (cargando) {
    return <div className="p-8 text-center text-slate-500">Cargando perfil...</div>;
  }

  return (
    <div className="animate-fade-in max-w-4xl mx-auto space-y-6">
      
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Mi Perfil</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          Gestiona tu información personal y foto
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Tarjeta Izquierda: Avatar Editable */}
        <Card className="p-6 flex flex-col items-center space-y-4 h-fit relative">
          
          <div className="w-full flex justify-center">
            <div className="relative group cursor-pointer" onClick={alHacerClicEnFoto}>
              {/* Círculo de la imagen o iniciales */}
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white dark:border-slate-700 shadow-lg bg-slate-100 flex items-center justify-center">
                {form.avatar ? (
                  <img 
                    src={form.avatar} 
                    alt="Avatar" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl font-bold text-slate-400">
                    {(form.first_name?.[0] || form.username?.[0] || 'U').toUpperCase()}
                  </span>
                )}
              </div>

              {/* Overlay al pasar el mouse (Efecto Hover) */}
              <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-8 h-8 text-white" />
              </div>

              {/* Spinner si está subiendo */}
              {subiendoFoto && (
                <div className="absolute inset-0 bg-white/80 dark:bg-black/50 rounded-full flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
                </div>
              )}
            </div>
          </div>

          {/* Input oculto para el archivo */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={alSeleccionarArchivo} 
            className="hidden" 
            accept="image/*"
          />

          <div className="pt-2 text-center w-full">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white break-words">
              {form.first_name} {form.last_name}
            </h2>
            {form.username && (
              <p className="text-slate-500 dark:text-slate-400">@{form.username}</p>
            )}
            <p className="text-xs text-brand-600 mt-1 cursor-pointer hover:underline" onClick={alHacerClicEnFoto}>
              Cambiar foto de perfil
            </p>
          </div>

          <div className="w-full pt-4 border-t border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-slate-500">Rol</span>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">
                {form.rol}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-slate-500">Estado</span>
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full font-medium">
                Activo
              </span>
            </div>
          </div>
        </Card>

        {/* Tarjeta Derecha: Formulario (Igual que antes) */}
        <Card className="col-span-1 md:col-span-2 p-6">
          <form onSubmit={manejarGuardar} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div>
                <label className="block text-sm font-medium mb-1">Nombres</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border rounded-lg"
                    value={form.first_name}
                    onChange={e => setForm({...form, first_name: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Apellidos</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border rounded-lg"
                    value={form.last_name}
                    onChange={e => setForm({...form, last_name: e.target.value})}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Nombre de Usuario (Username)</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border rounded-lg"
                    value={form.username}
                    onChange={e => setForm({...form, username: e.target.value})}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Correo Electrónico</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    disabled
                    className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-900/50 border rounded-lg text-slate-500"
                    value={form.email}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Teléfono</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="tel"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border rounded-lg"
                    value={form.telefono}
                    onChange={e => setForm({...form, telefono: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Dirección</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border rounded-lg"
                    value={form.direccion}
                    onChange={e => setForm({...form, direccion: e.target.value})}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4"
                    checked={form.mfa_habilitado}
                    onChange={e => setForm({...form, mfa_habilitado: e.target.checked})}
                  />
                  <span className="text-sm font-medium">Habilitar Multi-Factor Authentication (MFA)</span>
                </label>
              </div>

            </div>

            <div className="pt-4 flex justify-end">
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Guardando...' : (
                  <span className="flex items-center gap-2">
                    <Save className="w-4 h-4" /> Guardar Cambios
                  </span>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default PerfilPage;