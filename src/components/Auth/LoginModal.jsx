import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BriefcaseBusiness,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../ToastContainer';
import { supabase } from '../../lib/supabase';

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

function LoginModal() {
  const {
    isLoginOpen,
    setIsLoginOpen,
    setIsRegisterOpen,
    login,
    isAuthActionLoading,
  } = useAuth();

  const { showToast } = useToast();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!isLoginOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isLoginOpen]);

  if (!isLoginOpen) return null;

  const closeModal = () => {
    setIsLoginOpen(false);
    setError('');
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setError('');

    try {
      const { error: googleError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (googleError) throw googleError;
    } catch (err) {
      console.error('Google login error:', err);
      setError('Не вдалося увійти через Google');
      showToast('Помилка входу через Google', 'error', 4000);
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const email = identifier.trim();

    if (!email || !password) {
      setError('Будь ласка, заповніть всі поля');
      showToast('Будь ласка, заповніть всі поля', 'warning', 3000);
      return;
    }

    try {
      await login(email, password);

      showToast('Вітаємо! Ви успішно увійшли', 'success', 5000);
      setIdentifier('');
      setPassword('');
      closeModal();
    } catch (err) {
      const message = err.message?.includes('Invalid login')
        ? 'Невірний email або пароль'
        : err.message || 'Помилка входу';

      setError(message);
      showToast(message, 'error', 4000);
    }
  };

  const handleSwitchToRegister = () => {
    setIsLoginOpen(false);
    setIsRegisterOpen(true);
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-slate-950/60 px-3 py-4 backdrop-blur-xl sm:px-5"
      onMouseDown={closeModal}
    >
      <div
        className="relative w-full max-w-[440px] overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.28)] sm:rounded-[34px]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-blue-400/15 blur-3xl" />

        <div className="relative p-4 xs:p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[12px] font-bold text-emerald-700">
                <Sparkles size={14} />
                Robota-CZ
              </div>

              <h2 className="text-[26px] font-black tracking-[-0.04em] text-slate-950 sm:text-[32px]">
                Вхід в акаунт
              </h2>

              <p className="mt-1 max-w-[330px] text-sm leading-5 text-slate-500">
                Увійди, щоб зберігати вакансії, додавати оголошення та керувати
                профілем.
              </p>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:-rotate-90 hover:bg-slate-50 hover:text-slate-950"
              aria-label="Закрити"
            >
              <X size={19} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading || isAuthActionLoading}
            className="group flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-extrabold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGoogleLoading ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            {isGoogleLoading ? 'Завантаження...' : 'Увійти через Google'}
          </button>

          <div className="my-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-200" />
            або
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error ? (
              <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-center text-sm font-bold text-red-600">
                {error}
              </div>
            ) : null}

            <label className="block">
              <span className="mb-1.5 block text-sm font-extrabold text-slate-700">
                Email
              </span>

              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={19}
                />
                <input
                  type="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="example@email.com"
                  autoComplete="email"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-12 pr-4 text-[15px] font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-extrabold text-slate-700">
                Пароль
              </span>

              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  size={19}
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-12 pr-12 text-[15px] font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label={
                    showPassword ? 'Сховати пароль' : 'Показати пароль'
                  }
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={isAuthActionLoading || isGoogleLoading}
              className="group mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-[15px] font-black text-white shadow-[0_18px_34px_rgba(5,150,105,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_40px_rgba(5,150,105,0.34)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isAuthActionLoading ? (
                <Loader2 size={19} className="animate-spin" />
              ) : null}
              {isAuthActionLoading ? 'Вхід...' : 'Увійти'}
              {!isAuthActionLoading ? (
                <ArrowRight
                  size={18}
                  className="transition group-hover:translate-x-1"
                />
              ) : null}
            </button>
          </form>

          <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <ShieldCheck size={16} className="text-emerald-600" />
              Дані захищені через Supabase Auth
            </div>
          </div>

          <div className="mt-5 text-center text-sm font-semibold text-slate-500">
            Немає акаунту?{' '}
            <button
              type="button"
              onClick={handleSwitchToRegister}
              className="font-black text-emerald-700 transition hover:text-emerald-800"
            >
              Створити акаунт
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginModal;
