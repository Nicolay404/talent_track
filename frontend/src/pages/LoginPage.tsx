import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { GlassCard } from '../components/layout/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_ROUTES, mapBackendRole } from '../constants/roles';
import LanguageSelector from '../components/ui/LanguageSelector';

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
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('auth.forgotPassword')}
          </p>
        </div>
      </GlassCard>
    </div>
  );
};

export default LoginPage;
