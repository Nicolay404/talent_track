import React, { useState } from 'react';
import { Settings, Database, Mail, Shield, Bell, Globe, Save } from 'lucide-react';
import Card from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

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

  const handleGuardar = () => {
    alert('Configuración guardada exitosamente');
    console.log('Nueva configuración:', configuracion);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Configuración del Sistema</h2>
          <p className="text-slate-500 dark:text-slate-400">Administra la configuración global de TalentTrack</p>
        </div>
        <Button onClick={handleGuardar}>
          <Save size={20} className="mr-2" />
          Guardar Cambios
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
          <Button variant="outline" className="w-full">
            <Database size={20} className="mr-2" />
            Realizar Backup Ahora
          </Button>
          <Button variant="outline" className="w-full">
            <Settings size={20} className="mr-2" />
            Limpiar Logs Antiguos
          </Button>
          <Button variant="outline" className="w-full text-red-600 border-red-300 hover:bg-red-50">
            <Shield size={20} className="mr-2" />
            Restablecer Sistema
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default ConfiguracionPage;
