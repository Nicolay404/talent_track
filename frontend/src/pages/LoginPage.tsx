import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, X, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import { GlassCard } from '../components/layout/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_ROUTES, mapBackendRole } from '../constants/roles';
import LanguageSelector from '../components/ui/LanguageSelector';
import apiClient from '../services/apiClient';

interface ValoresFormularioLogin {
  email: string;
  password: string;
}

const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const { register, handleSubmit } = useForm<ValoresFormularioLogin>();
  const [error, establecerError] = useState<string | null>(null);
  const [cargando, establecerCargando] = useState(false);
  const [loginExitoso, setLoginExitoso] = useState(false);
  
  // Estados para recuperación de contraseña
  const [showRecoverModal, setShowRecoverModal] = useState(false);
  const [emailRecover, setEmailRecover] = useState('');
  const [recoverStatus, setRecoverStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const navegar = useNavigate();
  const { iniciarSesion, usuario, tokenAcceso } = useAuth();

  // Efecto para redirigir cuando el usuario se carga después del login
  React.useEffect(() => {
    if (loginExitoso && usuario && tokenAcceso) {
      const rolUsuario = usuario.roles?.[0]?.nombre
        ? mapBackendRole(usuario.roles[0].nombre)
        : null;
      
      const rutaDestino = rolUsuario ? DEFAULT_ROUTES[rolUsuario] : '/superadmin/dashboard';
      navegar(rutaDestino, { replace: true });
    }
  }, [loginExitoso, usuario, tokenAcceso, navegar]);

  const alEnviar = async (valores: ValoresFormularioLogin) => {
    establecerError(null);
    establecerCargando(true);
    try {
      await iniciarSesion(valores.email, valores.password);
      // Marcar login exitoso para que el useEffect maneje la redirección
      setLoginExitoso(true);
    } catch (e) {
      establecerError(t('auth.invalidCredentials'));
      setLoginExitoso(false);
    } finally {
      establecerCargando(false);
    }
  };

  const handleRecoverPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailRecover) return;
    
    setRecoverStatus('sending');
    try {
      // Petición al backend (prefix api/users/ configurado en Django)
      await apiClient.post('/api/users/auth/password-reset/', { email: emailRecover });
      setRecoverStatus('sent');
      
      // Cerrar modal automáticamente después de un momento
      setTimeout(() => {
        if (recoverStatus === 'sent') {
          setShowRecoverModal(false);
          setRecoverStatus('idle');
          setEmailRecover('');
        }
      }, 4000);
    } catch (err) {
      console.error('Error recuperando contraseña:', err);
      setRecoverStatus('error');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-8">
      {/* Selector de idioma en esquina superior derecha */}
      <div className="absolute top-4 right-4">
        <LanguageSelector variant="dropdown" />
      </div>

      <GlassCard className="w-full max-w-md">
        {/* Logo y título */}
        <div className="mb-6 sm:mb-8 text-center">
          <div className="flex justify-center mb-4 sm:mb-6">
            <img 
              src="/src/assets/talenTrackLogo_SVG.svg" 
              alt="TalentTrack Logo" 
              className="h-12 sm:h-16 w-auto"
            />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('auth.welcomeBack')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2">
            {t('auth.accessYourAccount')}
          </p>
        </div>

        <form className="flex flex-col gap-4 sm:gap-5" onSubmit={handleSubmit(alEnviar)}>
          <Input
            label={t('auth.email')}
            type="email"
            placeholder="usuario@empresa.com"
            required
            {...register('email')}
          />
          <Input
            label={t('auth.password')}
            type="password"
            placeholder="••••••••"
            required
            {...register('password')}
          />

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400 flex items-center gap-2">
                <span>⚠️</span>
                {error}
              </p>
            </div>
          )}

          <Button type="submit" disabled={cargando} className="mt-2 w-full" size="lg">
            {cargando ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                {t('auth.loggingIn')}
              </span>
            ) : t('auth.loginButton')}
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700 text-center">
          <button 
            type="button"
            onClick={() => {
              setShowRecoverModal(true);
              setRecoverStatus('idle');
            }}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline transition-all"
          >
            {t('auth.forgotPassword')}
          </button>
        </div>
      </GlassCard>

      {/* Modal de Recuperación de Contraseña */}
      {showRecoverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <GlassCard className="w-full max-w-sm border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-500" />
                Recuperar Acceso
              </h2>
              <button 
                onClick={() => setShowRecoverModal(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                title="Cerrar"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {recoverStatus === 'sent' ? (
              <div className="py-6 text-center animate-in zoom-in-95 duration-300">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full mb-4">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-medium text-slate-900 dark:text-white mb-2">
                  ¡Correo Enviado!
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Si el correo existe, recibirás instrucciones en breve.<br/>
                  <span className="font-bold text-blue-500">Revisa tu terminal/consola de Django.</span>
                </p>
                <Button 
                  className="mt-6 w-full" 
                  variant="outline" 
                  onClick={() => setShowRecoverModal(false)}
                >
                  Entendido
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRecoverPassword} className="space-y-4">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Introduce tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
                </p>
                
                <div className="relative">
                  <Input
                    label="Correo Electrónico"
                    type="email"
                    placeholder="ejemplo@talenttrack.com"
                    value={emailRecover}
                    onChange={(e) => setEmailRecover(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                {recoverStatus === 'error' && (
                  <div className="flex items-center gap-2 p-3 text-xs text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <AlertCircle className="w-4 h-4" />
                    Hubo un problema al enviar el correo. Reintente.
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    className="flex-1"
                    onClick={() => setShowRecoverModal(false)}
                    disabled={recoverStatus === 'sending'}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1 gap-2"
                    disabled={recoverStatus === 'sending' || !emailRecover}
                  >
                    {recoverStatus === 'sending' ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Enviar
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
