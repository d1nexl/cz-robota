import { useEffect, useState } from 'react';
import {
  BellRing,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

const TG_CHANNEL_URL = 'https://t.me/robotaczcz2';

export default function TelegramSubscribePopup() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem('tg_popup_dismissed');
    const joined = localStorage.getItem('tg_popup_joined');

    if (dismissed === 'true' || joined === 'true') return;

    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 7000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        handleCloseForever();
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleCloseForever = () => {
    localStorage.setItem('tg_popup_dismissed', 'true');
    setIsOpen(false);
  };

  const handleJoin = () => {
    localStorage.setItem('tg_popup_joined', 'true');
    window.open(TG_CHANNEL_URL, '_blank', 'noopener,noreferrer');
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_top_left,rgba(34,158,217,0.20),transparent_32%),rgba(15,23,42,0.62)] p-3 backdrop-blur-md max-[640px]:items-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="telegram-popup-title"
      onClick={handleCloseForever}
    >
      <div
        className="relative w-full max-w-[440px] overflow-hidden rounded-[32px] border border-white/80 bg-[radial-gradient(circle_at_top_right,rgba(34,158,217,0.14),transparent_36%),linear-gradient(180deg,#ffffff,#f8fafc)] p-5 text-center shadow-[0_30px_90px_rgba(15,23,42,0.30)] ring-1 ring-slate-200/70 animate-[tgPopupIn_260ms_ease_both] max-[640px]:max-w-none max-[640px]:rounded-b-none max-[380px]:p-4"
        onClick={(event) => event.stopPropagation()}
      >
        <style>
          {`
            @keyframes tgPopupIn {
              from { opacity: 0; transform: translateY(14px) scale(0.98); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }

            @keyframes tgFloat {
              0%, 100% { transform: translateY(0) rotate(-3deg); }
              50% { transform: translateY(-5px) rotate(3deg); }
            }

            @keyframes tgPulse {
              0%, 100% { transform: scale(1); opacity: 0.55; }
              50% { transform: scale(1.12); opacity: 0.85; }
            }
          `}
        </style>

        <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#229ED9]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-6 h-40 w-40 rounded-full bg-emerald-300/20 blur-3xl" />

        <button
          type="button"
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-500 shadow-sm transition hover:rotate-90 hover:bg-white hover:text-slate-900 max-[380px]:right-3 max-[380px]:top-3 max-[380px]:h-9 max-[380px]:w-9"
          onClick={handleCloseForever}
          aria-label="Закрити"
        >
          <X size={19} />
        </button>

        <div className="relative mx-auto mt-2 flex h-20 w-20 items-center justify-center rounded-[28px] border border-sky-100 bg-sky-50 text-[#229ED9] shadow-inner max-[380px]:h-16 max-[380px]:w-16 max-[380px]:rounded-[22px]">
          <span className="absolute inset-0 rounded-[28px] bg-[#229ED9]/20 blur-xl animate-[tgPulse_2.2s_ease-in-out_infinite]" />
          <Send
            size={36}
            className="relative animate-[tgFloat_2.8s_ease-in-out_infinite] max-[380px]:h-8 max-[380px]:w-8"
            strokeWidth={2.3}
          />
        </div>

        <div className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-[#1d8ec3]">
          <Sparkles size={13} />
          Нові вакансії в Telegram
        </div>

        <h3
          id="telegram-popup-title"
          className="relative mt-3 text-[26px] font-black leading-tight tracking-[-0.05em] text-slate-950 max-[380px]:text-[22px]"
        >
          Підписатися на Telegram?
        </h3>

        <p className="relative mx-auto mt-2 max-w-[340px] text-sm font-semibold leading-6 text-slate-500 max-[380px]:text-[13px] max-[380px]:leading-5">
          У каналі публікуються нові вакансії по Чехії. Підпишись, щоб не
          пропускати свіжі оголошення та швидше відгукуватись.
        </p>

        <div className="relative mt-4 grid gap-2 rounded-[24px] border border-slate-200 bg-white/75 p-3 text-left shadow-sm">
          <FeatureRow
            icon={<Briefcase size={15} />}
            text="Нові вакансії з різних міст Чехії"
          />
          <FeatureRow
            icon={<BellRing size={15} />}
            text="Зручно слідкувати за оновленнями"
          />
          <FeatureRow
            icon={<CheckCircle2 size={15} />}
            text="Можна швидше написати роботодавцю"
          />
        </div>

        <div className="relative mt-5 grid gap-2 sm:grid-cols-[0.9fr_1.1fr]">
          <button
            type="button"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 hover:text-slate-900 active:translate-y-0"
            onClick={handleCloseForever}
          >
            Ні, дякую
          </button>

          <button
            type="button"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#229ED9] px-5 text-sm font-black text-white shadow-[0_16px_34px_rgba(34,158,217,0.30)] transition hover:-translate-y-0.5 hover:bg-[#1d8ec3] active:translate-y-0"
            onClick={handleJoin}
          >
            Перейти в Telegram
            <ExternalLink size={16} />
          </button>
        </div>

        <p className="relative mt-3 text-[11px] font-semibold leading-4 text-slate-400">
          Вікно більше не з’явиться після закриття або переходу.
        </p>
      </div>
    </div>
  );
}

function FeatureRow({ icon, text }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#229ED9] ring-1 ring-sky-100">
        {icon}
      </span>
      <span className="leading-5">{text}</span>
    </div>
  );
}
