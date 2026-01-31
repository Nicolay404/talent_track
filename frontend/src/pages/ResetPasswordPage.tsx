import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, CheckCircle2, AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { GlassCard } from '../components/layout/GlassCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import apiClient from '../services/apiClient';

const ResetPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const { uid, token } = useParams<{ uid: string; token: string }>();
  const navegar = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');

  // Password strength calculation
  const getStrength = (pass: string) => {
    if (!pass) return 0;
    let strength = 0;
    if (pass.length >= 8) strength += 1;
    if (/[A-Z]/.test(pass)) strength += 1;
    if (/[0-9]/.test(pass)) strength += 1;
    if (/[^A-Za-z0-9]/.test(pass)) strength += 1;
    return strength;
  };

  const strength = getStrength(password);
  const strengthColors = ['bg-slate-200 dark:bg-slate-800', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500'];
  const strengthText = ['', 'Muy débil', 'Débil', 'Media', 'Fuerte'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setStatus('loading');
    try {
      await apiClient.post('/api/users/auth/password-reset-confirm/', {
        uidb64: uid,
        token: token,
        password: password
      });
      setStatus('success');
    } catch (err: any) {
      console.error('Error al restablecer contraseña:', err);
      const msg = err.response?.data?.error || 'Hubo un error al restablecer tu contraseña. El enlace puede haber expirado.';
      setError(msg);
      setStatus('idle');
    }
  };

  if (status === 'success') {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-[#0a0c10] overflow-hidden px-4">
        {/* Background Decorative Blobs */}
        <div className="absolute top-0 -left-4 w-72 h-72 bg-brand-600/20 rounded-full blur-[128px] pointer-events-none"></div>
        <div className="absolute bottom-0 -right-4 w-72 h-72 bg-blue-600/20 rounded-full blur-[128px] pointer-events-none"></div>

        <GlassCard className="w-full max-w-md text-center py-12 animate-fade-in relative z-10 border-white/10">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-500/10 text-green-500 rounded-3xl mb-8 border border-green-500/20 shadow-lg shadow-green-500/10">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">
            ¡Todo listo!
          </h1>
          <p className="text-slate-400 mb-10 text-pretty">
            Tu contraseña ha sido restablecida con éxito. Ya puedes volver a entrar al sistema con tus nuevas credenciales.
          </p>
          <Button onClick={() => navegar('/login')} className="w-full h-12 text-base font-bold shadow-xl shadow-brand-600/20" size="lg">
            Ir al Inicio de Sesión
          </Button>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#0a0c10] overflow-hidden px-4 py-12">
      {/* Background Decorative Blobs */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-brand-600/10 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-blue-600/10 rounded-full blur-[140px] pointer-events-none"></div>

      <GlassCard className="w-full max-w-md animate-fade-in relative z-10 border-white/10 shadow-2xl overflow-hidden p-8 sm:p-10">
        <div className="mb-10 text-center">
          <div className="flex justify-center mb-8">
            <div className="p-4 bg-brand-500/10 text-brand-500 rounded-2xl border border-brand-500/20 shadow-lg shadow-brand-500/5">
              <Lock className="w-10 h-10" />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-3">
            Nueva Contraseña
          </h1>
          <p className="text-slate-400">
            Estás a un paso de recuperar el acceso a tu cuenta.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="space-y-4">
            <div className="relative group">
              <Input
                label="Nueva Contraseña"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
                autoComplete="new-password"
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1.5 text-slate-400 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                }
              />
              
              {/* Strength Indicator */}
              <div className="mt-2 space-y-2">
                <div className="flex gap-1 h-1.5 overflow-hidden">
                  {[1, 2, 3, 4].map((idx) => (
                    <div 
                      key={idx}
                      className={`flex-1 rounded-full transition-all duration-500 ${
                        idx <= strength ? strengthColors[strength] : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                {password && (
                  <p className={`text-[10px] uppercase tracking-wider font-bold transition-colors ${
                    strength <= 2 ? 'text-red-400' : strength === 3 ? 'text-yellow-400' : 'text-green-400'
                  }`}>
                    {strengthText[strength]}
                  </p>
                )}
              </div>
            </div>

            <Input
              label="Confirmar Contraseña"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl animate-shake flex items-start gap-4">
              <div className="p-1 bg-red-500/20 rounded-lg shrink-0">
                <AlertCircle className="w-5 h-5 text-red-500" />
              </div>
              <p className="text-sm text-red-200 leading-relaxed font-medium">
                {error}
              </p>
            </div>
          )}

          <div className="pt-2">
            <Button 
              type="submit" 
              disabled={status === 'loading'} 
              className="w-full h-12 text-base font-bold shadow-lg shadow-brand-600/20 active:scale-[0.98] transition-all" 
              size="lg"
            >
              {status === 'loading' ? (
                <span className="flex items-center gap-3">
                  <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Procesando...
                </span>
              ) : (
                'Establecer Contraseña'
              )}
            </Button>
          </div>

          <Link 
            to="/login"
            className="group flex items-center justify-center gap-2.5 text-sm text-slate-400 hover:text-white transition-all py-2"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Volver al inicio de sesión</span>
          </Link>
        </form>
      </GlassCard>

      {/* Subtle bottom text or company info */}
      <p className="absolute bottom-8 left-0 right-0 text-center text-xs text-slate-600 font-medium tracking-wide">
        &copy; 2024 TalentTrack. Todos los derechos reservados.
      </p>
    </div>
  );
};

export default ResetPasswordPage;
