// src/components/Auth/ResetPasswordModal.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from './ToastContainer';

function ResetPasswordModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
      setPassword('');
      setConfirmPassword('');
      setError('');
      setIsSuccess(false);
      setIsLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const closeModal = () => {
    onClose();
    if (isSuccess) {
      navigate('/');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!password) {
      setError('Будь ласка, введіть новий пароль');
      return;
    }

    if (password.length < 6) {
      setError('Пароль повинен містити хоча б 6 символів');
      return;
    }

    if (password !== confirmPassword) {
      setError('Паролі не співпадають');
      return;
    }

    setIsLoading(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateError) throw updateError;

      setIsSuccess(true);
      showToast(
        'Пароль успішно змінено! Тепер ви можете увійти з новим паролем.',
        'success',
        5000,
      );

      // Автоматично закриваємо модалку через 2 секунди
      setTimeout(() => {
        onClose();
        navigate('/');
      }, 2000);
    } catch (err) {
      console.error('Reset password error:', err);

      if (err.message.includes('expired')) {
        setError(
          'Посилання для скидання пароля застаріло. Будь ласка, надішліть нове посилання.',
        );
      } else {
        setError(err.message || 'Сталася помилка. Спробуйте ще раз.');
      }
    } finally {
      setIsLoading(false);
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
                {isSuccess ? 'Пароль змінено!' : 'Новий пароль'}
              </h2>

              <p className="mt-1 max-w-[330px] text-sm leading-5 text-slate-500">
                {isSuccess
                  ? 'Ваш пароль успішно змінено. Тепер ви можете увійти з новим паролем.'
                  : 'Введіть новий пароль для вашого акаунту.'}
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
                  Пароль успішно змінено
                </p>
                <p className="mt-2 text-xs text-emerald-600">
                  Тепер ви можете увійти з новим паролем
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="group mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-[16px] font-black text-white shadow-[0_18px_34px_rgba(5,150,105,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_40px_rgba(5,150,105,0.34)]"
              >
                <ArrowRight
                  size={18}
                  className="transition group-hover:translate-x-1"
                />
                Увійти в акаунт
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error ? (
                <div className="flex items-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                  <AlertCircle size={16} className="shrink-0" />
                  {error}
                </div>
              ) : null}

              <label className="block">
                <span className="mb-1.5 block text-sm font-extrabold text-slate-700">
                  Новий пароль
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
                    placeholder="мінімум 6 символів"
                    autoComplete="new-password"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-12 pr-12 text-[16px] font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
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

              <label className="block">
                <span className="mb-1.5 block text-sm font-extrabold text-slate-700">
                  Підтвердження пароля
                </span>

                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    size={19}
                  />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="повторіть пароль"
                    autoComplete="new-password"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-12 pr-12 text-[16px] font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    aria-label={
                      showConfirmPassword ? 'Сховати пароль' : 'Показати пароль'
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </label>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  Пароль повинен містити хоча б 6 символів
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="group mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-[16px] font-black text-white shadow-[0_18px_34px_rgba(5,150,105,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_40px_rgba(5,150,105,0.34)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <Loader2 size={19} className="animate-spin" />
                ) : null}
                {isLoading ? 'Збереження...' : 'Зберегти пароль'}
                {!isLoading ? (
                  <ArrowRight
                    size={18}
                    className="transition group-hover:translate-x-1"
                  />
                ) : null}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordModal;
