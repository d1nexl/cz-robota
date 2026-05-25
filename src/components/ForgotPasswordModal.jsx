// src/components/Auth/ForgotPasswordModal.jsx
import { useState, useEffect } from 'react';
import {
  ArrowRight,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ToastContainer';

function ForgotPasswordModal({ isOpen, onClose, onSwitchToLogin }) {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      // Скидаємо стан при закритті модалки
      setEmail('');
      setError('');
      setIsSuccess(false);
      setIsLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const closeModal = () => {
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError('Будь ласка, введіть email');
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Введіть коректний email');
      return;
    }

    setIsLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo: `${window.location.origin}/reset-password`,
        },
      );

      if (resetError) throw resetError;

      setIsSuccess(true);
      showToast(
        'Лист для відновлення пароля надіслано! Перевірте вашу пошту.',
        'success',
        5000,
      );
    } catch (err) {
      console.error('Reset password error:', err);

      // Навіть якщо email не існує, для безпеки показуємо однакове повідомлення
      setError(
        'Якщо акаунт з таким email існує, ви отримаєте лист для відновлення пароля.',
      );
      setIsSuccess(true); // Показуємо success UI для кращого UX
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    onClose();
    if (onSwitchToLogin) {
      onSwitchToLogin();
    }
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
                {isSuccess ? 'Перевірте пошту' : 'Відновлення пароля'}
              </h2>

              <p className="mt-1 max-w-[330px] text-sm leading-5 text-slate-500">
                {isSuccess
                  ? 'Ми надіслали інструкції для відновлення пароля на вашу електронну пошту.'
                  : 'Введіть ваш email і ми надішлемо посилання для скидання пароля.'}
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

          {isSuccess ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                  <CheckCircle2 size={28} className="text-emerald-600" />
                </div>
                <p className="text-sm font-semibold text-emerald-800">
                  Лист надіслано на {email}
                </p>
                <p className="mt-2 text-xs text-emerald-600">
                  Перевірте папку "Спам", якщо не знайшли лист в папці "Вхідні"
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  Посилання дійсне протягом 24 годин
                </div>
              </div>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="group mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-[16px] font-black text-white shadow-[0_18px_34px_rgba(5,150,105,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_40px_rgba(5,150,105,0.34)]"
              >
                <ArrowRight
                  size={18}
                  className="transition group-hover:translate-x-1"
                />
                Повернутися до входу
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error ? (
                <div className="flex items-center gap-2 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
                  <AlertCircle size={16} className="shrink-0" />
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    autoComplete="email"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-12 pr-4 text-[16px] font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    required
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={isLoading}
                className="group mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-[16px] font-black text-white shadow-[0_18px_34px_rgba(5,150,105,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_40px_rgba(5,150,105,0.34)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <Loader2 size={19} className="animate-spin" />
                ) : null}
                {isLoading ? 'Надсилання...' : 'Надіслати посилання'}
                {!isLoading ? (
                  <ArrowRight
                    size={18}
                    className="transition group-hover:translate-x-1"
                  />
                ) : null}
              </button>

              <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  Посилання для скидання пароля дійсне 24 години
                </div>
              </div>

              <div className="mt-5 text-center text-sm font-semibold text-slate-500">
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="font-black text-emerald-700 transition hover:text-emerald-800"
                >
                  Повернутися до входу
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ForgotPasswordModal;
