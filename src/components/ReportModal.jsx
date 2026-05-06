import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Copy,
  FileWarning,
  Flag,
  Megaphone,
  MessageSquareWarning,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from './ToastContainer';

const REASONS = [
  {
    id: 'spam',
    label: 'Спам або реклама',
    icon: Megaphone,
    hint: 'Реклама, масова розсилка або не по темі',
  },
  {
    id: 'fraud',
    label: 'Шахрайство або обман',
    icon: ShieldAlert,
    hint: 'Підозріла схема, просять гроші або документи',
  },
  {
    id: 'inappropriate',
    label: 'Недопустимий вміст',
    icon: Ban,
    hint: 'Образи, небезпечний або незаконний контент',
  },
  {
    id: 'fake',
    label: 'Фейкове оголошення',
    icon: FileWarning,
    hint: 'Нереальні умови, неправдиві дані',
  },
  {
    id: 'duplicate',
    label: 'Дублікат',
    icon: Copy,
    hint: 'Оголошення повторюється багато разів',
  },
  {
    id: 'other',
    label: 'Інша причина',
    icon: MessageSquareWarning,
    hint: 'Інша проблема, яку варто перевірити',
  },
];

function ReportModal({ isOpen, onClose, targetType, targetId, targetTitle }) {
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const targetLabel =
    targetType === 'job'
      ? 'вакансію'
      : targetType === 'resume'
        ? 'резюме'
        : targetType === 'user'
          ? 'користувача'
          : 'відгук';

  const selectedReason = REASONS.find((item) => item.id === reason);

  const resetForm = () => {
    setReason('');
    setDescription('');
    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!reason) {
      showToast('Виберіть причину скарги', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: authData } = await supabase.auth.getUser();

      const { error } = await supabase.from('reports').insert({
        reporter_id: authData?.user?.id || null,
        target_type: targetType,
        target_id: targetId,
        reason: selectedReason?.label || reason,
        description: description.trim() || null,
      });

      if (error) throw error;

      showToast(
        'Скаргу надіслано. Ми розглянемо її найближчим часом.',
        'success',
        5000,
      );

      resetForm();
      onClose();
    } catch (error) {
      console.error('Error submitting report:', error);
      showToast('Помилка при надсиланні скарги', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[3000] flex items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_top_left,rgba(239,68,68,0.16),transparent_30%),rgba(15,23,42,0.62)] p-3 backdrop-blur-md max-[640px]:items-end"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-[32px] border border-white/80 bg-[radial-gradient(circle_at_top_right,rgba(239,68,68,0.09),transparent_34%),linear-gradient(180deg,#ffffff,#f8fafc)] shadow-[0_32px_100px_rgba(15,23,42,0.30)] ring-1 ring-slate-200/70 animate-[reportModalIn_260ms_ease_both] max-[640px]:max-h-[94dvh] max-[640px]:rounded-b-none max-[380px]:rounded-t-[26px]"
        onClick={(event) => event.stopPropagation()}
      >
        <style>
          {`
            @keyframes reportModalIn {
              from { opacity: 0; transform: translateY(16px) scale(0.98); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }

            @keyframes reportWarnPulse {
              0%, 100% { transform: scale(1); opacity: 0.55; }
              50% { transform: scale(1.12); opacity: 0.9; }
            }
          `}
        </style>

        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-red-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-8 h-52 w-52 rounded-full bg-orange-300/15 blur-3xl" />

        <header className="relative border-b border-slate-200/80 bg-white/85 px-4 py-4 backdrop-blur-2xl sm:px-5">
          <div className="flex items-start gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[20px] border border-red-100 bg-red-50 text-red-600 shadow-inner">
              <span className="absolute inset-0 rounded-[20px] bg-red-300/25 blur-xl animate-[reportWarnPulse_2.2s_ease-in-out_infinite]" />
              <Flag size={23} className="relative" />
            </div>

            <div className="min-w-0 flex-1 pr-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-red-600">
                <Sparkles size={12} />
                Модерація Robota-CZ
              </div>

              <h3
                id="report-modal-title"
                className="mt-2 text-xl font-black leading-tight tracking-[-0.04em] text-slate-950 max-[380px]:text-lg"
              >
                Поскаржитись на {targetLabel}
              </h3>

              <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                Допоможіть нам прибирати фейки, спам і небезпечні оголошення.
              </p>
            </div>

            <button
              type="button"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:rotate-90 hover:bg-slate-50 hover:text-slate-900"
              onClick={handleClose}
              disabled={isSubmitting}
              aria-label="Закрити"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        <form
          onSubmit={handleSubmit}
          className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 [-webkit-overflow-scrolling:touch] sm:px-5"
        >
          <section className="rounded-[24px] border border-slate-200 bg-white/80 p-3 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.1em] text-slate-400">
              <FileWarning size={14} />
              Об’єкт скарги
            </div>

            <div className="break-words rounded-2xl bg-slate-50 px-3 py-3 text-sm font-bold leading-6 text-slate-700 ring-1 ring-slate-100">
              <span className="font-black text-slate-950">
                {targetTitle || 'Без назви'}
              </span>
            </div>
          </section>

          <section className="mt-4">
            <label className="mb-3 flex items-center gap-2 text-sm font-black text-slate-800">
              <AlertTriangle size={16} className="text-red-500" />
              Причина скарги *
            </label>

            <div className="grid gap-2 sm:grid-cols-2">
              {REASONS.map((item) => {
                const Icon = item.icon;
                const active = reason === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`group min-h-[92px] rounded-[22px] border p-3 text-left transition hover:-translate-y-0.5 active:translate-y-0 ${
                      active
                        ? 'border-red-200 bg-red-50 shadow-[0_14px_34px_rgba(239,68,68,0.10)]'
                        : 'border-slate-200 bg-white hover:border-red-200 hover:bg-red-50/40'
                    }`}
                    onClick={() => setReason(item.id)}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 transition ${
                          active
                            ? 'bg-white text-red-600 ring-red-100'
                            : 'bg-slate-50 text-slate-500 ring-slate-100 group-hover:text-red-500'
                        }`}
                      >
                        <Icon size={18} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-sm font-black leading-snug ${
                            active ? 'text-red-700' : 'text-slate-800'
                          }`}
                        >
                          {item.label}
                        </span>
                        <span className="mt-1 block text-xs font-semibold leading-4 text-slate-500">
                          {item.hint}
                        </span>
                      </span>

                      {active && (
                        <CheckCircle2
                          size={18}
                          className="shrink-0 text-red-600"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mt-4">
            <label className="mb-2 block text-sm font-black text-slate-800">
              Додатковий коментар{' '}
              <span className="font-bold text-slate-400">(необов’язково)</span>
            </label>

            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Опишіть детальніше, що саме викликає підозру..."
              rows={4}
              className="min-h-[120px] w-full resize-none rounded-[22px] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-red-200 focus:border-red-300 focus:ring-4 focus:ring-red-100 max-[380px]:text-[16px]"
            />

            <p className="mt-2 text-xs font-semibold leading-5 text-slate-400">
              Чим більше деталей — тим швидше адміністрація зможе перевірити
              скаргу.
            </p>
          </section>

          <div className="mt-5 rounded-[22px] border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-left">
            <p className="text-xs font-bold leading-5 text-amber-800">
              Скарга не видаляє оголошення автоматично. Адміністрація перевірить
              її і прийме рішення.
            </p>
          </div>
        </form>

        <footer className="relative grid gap-2 border-t border-slate-200/80 bg-white/90 px-4 py-4 backdrop-blur-2xl sm:grid-cols-2 sm:px-5">
          <button
            type="button"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 hover:text-slate-900 active:translate-y-0 disabled:opacity-60"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Скасувати
          </button>

          <button
            type="submit"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 text-sm font-black text-white shadow-[0_16px_34px_rgba(220,38,38,0.24)] transition hover:-translate-y-0.5 hover:bg-red-700 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            disabled={isSubmitting}
            onClick={handleSubmit}
          >
            {isSubmitting ? 'Надсилання...' : 'Надіслати скаргу'}
            <AlertTriangle size={16} />
          </button>
        </footer>
      </div>
    </div>
  );
}

export default ReportModal;
