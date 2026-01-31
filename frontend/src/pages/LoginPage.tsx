import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, X, Send, AlertCircle, CheckCircle2, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { GlassCard } from '../components/layout/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_ROUTES, mapBackendRole } from '../constants/roles';
import LanguageSelector from '../components/ui/LanguageSelector';
import apiClient from '../services/apiClient';
import LogoLoader from '../components/common/LogoLoader';

// Assets
import FondoLogin from '../assets/FondoLogin.png';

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
  const [modoOscuro, setModoOscuro] = useState(false);
  
  // Estados para recuperación de contraseña
  const [showRecoverModal, setShowRecoverModal] = useState(false);
  const [emailRecover, setEmailRecover] = useState('');
  const [recoverStatus, setRecoverStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const navegar = useNavigate();
  const { iniciarSesion, usuario, tokenAcceso } = useAuth();

  // Efecto para manejar el tema oscuro/claro
  useEffect(() => {
    const temaGuardado = localStorage.getItem('tt_theme');
    if (temaGuardado === 'dark' || (!temaGuardado && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setModoOscuro(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    const nuevoModo = !modoOscuro;
    setModoOscuro(nuevoModo);
    if (nuevoModo) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('tt_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('tt_theme', 'light');
    }
  };

  // Efecto para redirigir cuando el usuario se carga después del login
  useEffect(() => {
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
      await apiClient.post('/api/users/auth/password-reset/', { email: emailRecover });
      setRecoverStatus('sent');
      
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-900">
      <style>{`
        @keyframes slideInRight {
          from { 
            transform: translateX(100%); 
            opacity: 0; 
          }
          to { 
            transform: translateX(0); 
            opacity: 1; 
          }
        }
        @keyframes rotate-border {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .animate-split-card {
          animation: slideInRight 1.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .border-glow-wrapper {
          position: relative;
          padding: 2px;
          overflow: hidden;
          background: rgba(185, 28, 28, 0.1);
        }
        .border-glow-wrapper::before {
          content: '';
          position: absolute;
          width: 200%;
          height: 200%;
          top: -50%;
          left: -50%;
          background: conic-gradient(
            transparent, 
            transparent, 
            transparent, 
            #ef4444 80%, 
            #b91c1c 100%
          );
          animation: rotate-border 6s linear infinite;
          z-index: 0;
        }
        .slanted-edge {
          clip-path: polygon(0 0, 100% 0, 80% 100%, 0 100%);
        }
      `}</style>

      {/* 1. Fondo con imagen nítida (Sin líneas oblicuas) */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat transition-all duration-700 blur-[4px]"
        style={{ backgroundImage: `url(${FondoLogin})` }}
      >
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Controles superiores (Idioma y Tema) */}
      <div className="absolute top-8 right-8 z-30 flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="group p-3.5 rounded-full bg-white/80 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-900 border border-slate-200 dark:border-white/20 text-slate-800 dark:text-amber-400 transition-all backdrop-blur-2xl shadow-2xl hover:scale-110 active:scale-95"
          title={modoOscuro ? 'Modo Claro' : 'Modo Oscuro'}
        >
          {modoOscuro ? (
            <Sun size={22} className="group-hover:rotate-90 transition-transform duration-500" />
          ) : (
            <Moon size={22} className="group-hover:-rotate-45 transition-transform duration-500" />
          )}
        </button>
        <div className="bg-white/80 dark:bg-slate-900/50 border border-slate-200 dark:border-white/20 rounded-2xl px-2 py-0.5 backdrop-blur-2xl shadow-2xl text-slate-800 dark:text-white transition-all hover:bg-white dark:hover:bg-slate-900">
          <LanguageSelector variant="dropdown" />
        </div>
      </div>

      {/* 2. Tarjeta de Login (Split Card) con Borde Animado */}
      <div className="relative z-10 w-full max-w-5xl mx-4 animate-split-card">
        <div className="border-glow-wrapper rounded-[32px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]">
          <div className="relative z-10 flex flex-col md:flex-row bg-white dark:bg-[#1a1a2e] rounded-[30px] overflow-hidden">
            
            {/* Lado Izquierdo: Hero Image con Slanted Edge */}
            <div className="hidden md:block md:w-[45%] relative bg-slate-200 z-10 slanted-edge">
              <img 
                src={FondoLogin} 
                alt="Workplace" 
                className="absolute inset-0 w-full h-full object-cover scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-10">
                <h2 className="text-3xl font-bold text-white mb-2">Tu talento, nuestra prioridad.</h2>
                <p className="text-white/80 text-sm max-w-[80%]">La plataforma multiempresa que simplifica tu día a día.</p>
              </div>
            </div>

            {/* Lado Derecho: Formulario con Fondo Sólido Uniforme */}
            <div className="relative w-full md:w-[60%] md:-ml-[5%] p-8 sm:p-14 bg-white dark:bg-[#1a1a2e] flex flex-col justify-center min-h-[600px] z-0">
              {/* Contenedor de contenido centrado */}
              <div className="relative z-10 flex flex-col items-center">
                {/* Logo y Encabezado - Centrados visualmente */}
                <div className="mb-10 flex flex-col items-center text-center">
                  <img 
                    src="/src/assets/talenTrackLogo_SVG.svg" 
                    alt="TalentTrack Logo" 
                    className="h-14 w-auto mb-8 dark:brightness-110 transform translate-x-1"
                  />
                  <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                    {t('auth.welcomeBack')}
                  </h1>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">
                    {t('auth.accessYourAccount')}
                  </p>
                </div>

                <form className="flex flex-col gap-6 w-full max-w-sm" onSubmit={handleSubmit(alEnviar)}>
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">
                      {t('auth.email')}
                    </label>
                    <Input
                      type="email"
                      placeholder="usuario@empresa.com"
                      required
                      {...register('email')}
                      className="h-12 px-4 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">
                      {t('auth.password')}
                    </label>
                    <div className="relative">
                      <Input
                        type={mostrarPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        required
                        {...register('password')}
                        className="h-12 px-4 pr-12 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setMostrarPassword(!mostrarPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-500 transition-colors"
                        tabIndex={-1}
                      >
                        {mostrarPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl animate-fade-in flex items-center gap-3">
                      <AlertCircle className="text-red-600 dark:text-red-400 flex-shrink-0" size={18} />
                      <p className="text-sm text-red-600 dark:text-red-400 font-semibold">
                        {error}
                      </p>
                    </div>
                  )}

                  <Button 
                    type="submit" 
                    disabled={cargando} 
                    className="mt-4 h-14 w-full bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-lg font-bold shadow-lg shadow-brand-600/30 transform hover:translate-y-[-2px] active:translate-y-[0] transition-all duration-200 border-none" 
                  >
                    {cargando ? (
                      <div className="flex items-center gap-3">
                        <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                        {t('auth.loggingIn')}
                      </div>
                    ) : t('auth.loginButton')}
                  </Button>
                </form>

                <div className="mt-auto pt-10 text-center">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowRecoverModal(true);
                      setRecoverStatus('idle');
                    }}
                    className="group text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors flex items-center justify-center gap-2 mx-auto"
                  >
                    <span>{t('auth.forgotPassword')}</span>
                    <div className="w-1.5 h-1.5 rounded-full bg-slate-300 group-hover:bg-brand-500 transition-colors" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Recuperación de Contraseña */}
      {showRecoverModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 p-8 sm:p-10 rounded-[25px] shadow-2xl scale-in-center border border-white/10">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <Mail className="w-6 h-6" />
                </div>
                {t('auth.forgotPassword')}
              </h2>
              <button 
                onClick={() => setShowRecoverModal(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                title="Cerrar"
              >
                <X className="w-6 h-6 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300" />
              </button>
            </div>

            {recoverStatus === 'sent' ? (
              <div className="py-6 text-center animate-in zoom-in-95 duration-500">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-green-500/10 text-green-500 rounded-3xl mb-8">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                  ¡Correo Enviado!
                </h3>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed mb-8">
                  Hemos enviado las instrucciones a tu correo.<br/>
                  <span className="font-semibold text-brand-600">Revisa tu bandeja de entrada o spam.</span>
                </p>
                <Button 
                  className="w-full h-14 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-lg" 
                  onClick={() => setShowRecoverModal(false)}
                >
                  Entendido
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRecoverPassword} className="space-y-8">
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  Introduce tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña de forma segura.
                </p>
                
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">
                    {t('auth.email')}
                  </label>
                  <Input
                    type="email"
                    placeholder="ejemplo@talenttrack.com"
                    value={emailRecover}
                    onChange={(e) => setEmailRecover(e.target.value)}
                    required
                    autoFocus
                    className="h-12 px-4 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50"
                  />
                </div>

                {recoverStatus === 'error' && (
                  <div className="flex items-center gap-3 p-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    Hubo un problema. Por favor, reintenta en unos momentos.
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    className="flex-1 h-14 rounded-xl font-bold text-slate-600 dark:text-slate-400"
                    onClick={() => setShowRecoverModal(false)}
                    disabled={recoverStatus === 'sending'}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1 h-14 gap-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold shadow-lg shadow-brand-600/30"
                    disabled={recoverStatus === 'sending' || !emailRecover}
                  >
                    {recoverStatus === 'sending' ? (
                      <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Enviar
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Pantalla de carga animada (LogoLoader) */}
      {(cargando || loginExitoso) && <LogoLoader />}
    </div>
  );
};

export default LoginPage;

