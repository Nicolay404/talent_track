import React, { useEffect, useState } from 'react';
import { Settings, Database, Mail, Shield, Bell, Globe, Save } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { serviciosExtendidos } from '../../services/serviciosExtendidos';

const ConfiguracionPage: React.FC = () => {
  const [configuracion, setConfiguracion] = useState({
    nombre_sistema: 'TalentTrack',
    email_soporte: 'soporte@talenttrack.com',
    idioma: 'es',
    zona_horaria: 'America/Lima',
    modo_mantenimiento: false,
    registro_publico: false,
    notificaciones_email: true,
    backup_automatico: true,
    frecuencia_backup: 'diario',
    retencion_logs: 90,
    tamano_max_archivo: 10,
    sesion_timeout: 30,
  });

  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [modalAccion, setModalAccion] = useState<'backup' | 'limpiar_logs' | 'restablecer' | null>(null);
  const [passwordConfirmacion, setPasswordConfirmacion] = useState('');
  const [errorConfirmacion, setErrorConfirmacion] = useState<string | null>(null);
  const [ejecutandoAccion, setEjecutandoAccion] = useState(false);

  const recargarConfiguracion = async () => {
    try {
      setCargando(true);
      const data = await serviciosExtendidos.configuracion.obtenerConfiguracionSistema();

      setConfiguracion((prev) => ({
        ...prev,
        // General
        nombre_sistema: data.nombre_sistema ?? prev.nombre_sistema,
        email_soporte: data.email_soporte ?? prev.email_soporte,
        idioma: data.idioma ?? prev.idioma,
        zona_horaria: data.zona_horaria ?? prev.zona_horaria,
        // Seguridad / acceso
        modo_mantenimiento: !!data.modo_mantenimiento,
        registro_publico: !!data.permite_registro,
        sesion_timeout: data.timeout_minutos ?? prev.sesion_timeout,
        // Notificaciones
        notificaciones_email: data.notificaciones_email ?? prev.notificaciones_email,
        // Backups / logs
        backup_automatico: data.backup_automatico ?? prev.backup_automatico,
        frecuencia_backup: data.frecuencia_backup || prev.frecuencia_backup,
        retencion_logs: data.retencion_logs ?? prev.retencion_logs,
        tamano_max_archivo: data.tamano_max_archivo ?? prev.tamano_max_archivo,
      }));
    } catch (error) {
      console.error('Error al recargar la configuración del sistema:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    recargarConfiguracion();
  }, []);

  const handleGuardar = async () => {
    try {
      setGuardando(true);

      const payload = {
        // General
        nombre_sistema: configuracion.nombre_sistema,
        email_soporte: configuracion.email_soporte,
        idioma: configuracion.idioma,
        zona_horaria: configuracion.zona_horaria,
        // Seguridad / acceso
        modo_mantenimiento: configuracion.modo_mantenimiento,
        permite_registro: configuracion.registro_publico,
        timeout_minutos: configuracion.sesion_timeout,
        // Notificaciones
        notificaciones_email: configuracion.notificaciones_email,
        // Backups / logs
        backup_automatico: configuracion.backup_automatico,
        frecuencia_backup: configuracion.frecuencia_backup,
        retencion_logs: configuracion.retencion_logs,
        tamano_max_archivo: configuracion.tamano_max_archivo,
      };

      await serviciosExtendidos.configuracion.actualizarConfiguracionSistema(payload);
      alert('Configuración guardada exitosamente');
    } catch (error) {
      console.error('Error al guardar la configuración del sistema:', error);
      alert('Error al guardar la configuración del sistema');
    } finally {
      setGuardando(false);
    }
  };

  const abrirModalAccion = (accion: 'backup' | 'limpiar_logs' | 'restablecer') => {
    setModalAccion(accion);
    setPasswordConfirmacion('');
    setErrorConfirmacion(null);
  };

  const handleConfirmarAccion = async () => {
    if (!modalAccion) return;

    if (!passwordConfirmacion) {
      setErrorConfirmacion('La contraseña es obligatoria');
      return;
    }

    try {
      setEjecutandoAccion(true);

      if (modalAccion === 'backup') {
        await serviciosExtendidos.configuracion.ejecutarBackupAhora(passwordConfirmacion);
        alert('Backup ejecutado correctamente (simulado)');
      } else if (modalAccion === 'limpiar_logs') {
        await serviciosExtendidos.configuracion.limpiarLogs(passwordConfirmacion);
        alert('Logs antiguos limpiados correctamente');
      } else if (modalAccion === 'restablecer') {
        await serviciosExtendidos.configuracion.restablecerSistema(passwordConfirmacion);
        await recargarConfiguracion();
        alert('Configuración del sistema restablecida a valores por defecto');
      }

      setModalAccion(null);
      setPasswordConfirmacion('');
      setErrorConfirmacion(null);
    } catch (error) {
      console.error('Error al ejecutar acción crítica del sistema:', error);
      setErrorConfirmacion('Contraseña incorrecta o error al ejecutar la acción.');
    } finally {
      setEjecutandoAccion(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Configuración del Sistema</h2>
          <p className="text-slate-500 dark:text-slate-400">Administra la configuración global de TalentTrack</p>
        </div>
        <Button onClick={handleGuardar} disabled={guardando || cargando}>
          <Save size={20} className="mr-2" />
          {guardando ? 'Guardando...' : 'Guardar Cambios'}
        </Button>
      </div>

      {/* Configuración General */}
      <Card title="General">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nombre del Sistema
            </label>
            <input
              type="text"
              value={configuracion.nombre_sistema}
              onChange={(e) => setConfiguracion({ ...configuracion, nombre_sistema: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email de Soporte
            </label>
            <input
              type="email"
              value={configuracion.email_soporte}
              onChange={(e) => setConfiguracion({ ...configuracion, email_soporte: e.target.value })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Idioma
              </label>
              <select
                value={configuracion.idioma}
                onChange={(e) => setConfiguracion({ ...configuracion, idioma: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="pt">Português</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Zona Horaria
              </label>
              <select
                value={configuracion.zona_horaria}
                onChange={(e) => setConfiguracion({ ...configuracion, zona_horaria: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="America/Lima">Lima (UTC-5)</option>
                <option value="America/Mexico_City">Ciudad de México (UTC-6)</option>
                <option value="America/Bogota">Bogotá (UTC-5)</option>
                <option value="America/Buenos_Aires">Buenos Aires (UTC-3)</option>
              </select>
            </div>
          </div>
        </div>
      </Card>

      {/* Seguridad */}
      <Card title="Seguridad y Acceso">
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <div className="flex items-center gap-3">
              <Shield className="text-brand-600" size={20} />
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Modo Mantenimiento</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Desactiva el acceso temporal al sistema</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={configuracion.modo_mantenimiento}
                onChange={(e) => setConfiguracion({ ...configuracion, modo_mantenimiento: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
            </label>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <div className="flex items-center gap-3">
              <Globe className="text-brand-600" size={20} />
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Registro Público</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Permite nuevos registros sin invitación</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={configuracion.registro_publico}
                onChange={(e) => setConfiguracion({ ...configuracion, registro_publico: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Timeout de Sesión (minutos)
            </label>
            <input
              type="number"
              value={configuracion.sesion_timeout}
              onChange={(e) => setConfiguracion({ ...configuracion, sesion_timeout: parseInt(e.target.value) })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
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
                <p className="text-sm text-slate-500 dark:text-slate-400">Envía notificaciones a usuarios por correo</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={configuracion.notificaciones_email}
                onChange={(e) => setConfiguracion({ ...configuracion, notificaciones_email: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
            </label>
          </div>
        </div>
      </Card>

      {/* Base de Datos y Backups */}
      <Card title="Base de Datos y Backups">
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
            <div className="flex items-center gap-3">
              <Database className="text-brand-600" size={20} />
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Backup Automático</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Realiza copias de seguridad periódicas</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={configuracion.backup_automatico}
                onChange={(e) => setConfiguracion({ ...configuracion, backup_automatico: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:ring-4 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Frecuencia de Backup
              </label>
              <select
                value={configuracion.frecuencia_backup}
                onChange={(e) => setConfiguracion({ ...configuracion, frecuencia_backup: e.target.value })}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="horario">Horario</option>
                <option value="diario">Diario</option>
                <option value="semanal">Semanal</option>
                <option value="mensual">Mensual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Retención de Logs (días)
              </label>
              <input
                type="number"
                value={configuracion.retencion_logs}
                onChange={(e) => setConfiguracion({ ...configuracion, retencion_logs: parseInt(e.target.value) })}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tamaño Máximo de Archivo (MB)
            </label>
            <input
              type="number"
              value={configuracion.tamano_max_archivo}
              onChange={(e) => setConfiguracion({ ...configuracion, tamano_max_archivo: parseInt(e.target.value) })}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </Card>

      {/* Acciones de mantenimiento */}
      <Card title="Mantenimiento del Sistema">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => abrirModalAccion('backup')}
          >
            <Database size={20} className="mr-2" />
            Realizar Backup Ahora
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => abrirModalAccion('limpiar_logs')}
          >
            <Settings size={20} className="mr-2" />
            Limpiar Logs Antiguos
          </Button>
          <Button
            variant="outline"
            className="w-full text-red-600 border-red-300 hover:bg-red-50"
            onClick={() => abrirModalAccion('restablecer')}
          >
            <Shield size={20} className="mr-2" />
            Restablecer Sistema
          </Button>
        </div>
      </Card>

      <Modal
        isOpen={modalAccion !== null}
        onClose={() => {
          if (ejecutandoAccion) return;
          setModalAccion(null);
          setPasswordConfirmacion('');
          setErrorConfirmacion(null);
        }}
        title={
          modalAccion === 'backup'
            ? 'Confirmar ejecución de backup'
            : modalAccion === 'limpiar_logs'
              ? 'Confirmar limpieza de logs'
              : 'Confirmar restablecimiento del sistema'
        }
        size="sm"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          {modalAccion === 'backup'
            ? 'Esta acción ejecutará un backup de la base de datos. Para continuar, ingresa tu contraseña de superadmin.'
            : modalAccion === 'limpiar_logs'
              ? 'Esta acción eliminará registros de auditoría antiguos. Para continuar, ingresa tu contraseña de superadmin.'
              : 'Esta acción restablecerá configuraciones críticas del sistema. Para continuar, ingresa tu contraseña de superadmin.'}
        </p>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Contraseña
          </label>
          <Input
            type="password"
            value={passwordConfirmacion}
            onChange={(e) => {
              setPasswordConfirmacion(e.target.value);
              if (errorConfirmacion) setErrorConfirmacion(null);
            }}
            placeholder="Ingresa tu contraseña"
          />
          {errorConfirmacion && (
            <p className="text-sm text-red-500">{errorConfirmacion}</p>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (ejecutandoAccion) return;
              setModalAccion(null);
              setPasswordConfirmacion('');
              setErrorConfirmacion(null);
            }}
            disabled={ejecutandoAccion}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleConfirmarAccion}
            disabled={ejecutandoAccion || !passwordConfirmacion}
            className={modalAccion === 'restablecer' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
          >
            {ejecutandoAccion ? 'Procesando...' : 'Confirmar'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default ConfiguracionPage;
