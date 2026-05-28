// TelegramChannelBlockedPopup.jsx
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  X,
  Send,
  Shield,
  Users,
  Bell,
  Rocket,
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';

const NEW_TG_CHANNEL_URL = 'https://t.me/robotaczcz2';

export default function TelegramChannelBlockedPopup() {
  const { user, isLoading: authLoading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    // Чекаємо поки auth завантажиться
    if (authLoading) return;

    // Перевіряємо, чи користувач вже бачив це повідомлення
    const dismissed = localStorage.getItem('tg_blocked_popup_dismissed');

    // Якщо вже закрив - не показуємо
    if (dismissed === 'true') {
      setHasChecked(true);
      return;
    }

    // Показуємо ТІЛЬКИ зареєстрованим користувачам (user існує)
    if (user?.id) {
      console.log(
        '👤 Зареєстрований користувач - показуємо повідомлення про блокування',
      );
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 3000);

      setHasChecked(true);
      return () => clearTimeout(timer);
    } else {
      // Не зареєстрований - не показуємо, але позначаємо як перевірено
      console.log(
        '🆕 Не зареєстрований користувач - не показуємо повідомлення',
      );
      setHasChecked(true);
    }
  }, [authLoading, user?.id]);

  useEffect(() => {
    if (!isOpen) return;

    // Блокуємо скрол сторінки
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Закриття по Escape
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        handleDismiss();
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleDismiss = () => {
    localStorage.setItem('tg_blocked_popup_dismissed', 'true');
    setIsOpen(false);
  };

  const handleJoinNewChannel = () => {
    localStorage.setItem('tg_blocked_popup_dismissed', 'true');
    window.open(NEW_TG_CHANNEL_URL, '_blank', 'noopener,noreferrer');
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.75),rgba(0,0,0,0.85))] p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blocked-popup-title"
      onClick={handleDismiss}
    >
      <div
        className="relative w-full max-w-[480px] overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-center shadow-2xl animate-[tgBlockedPopupIn_300ms_cubic-bezier(0.34,1.2,0.64,1)_both] max-[640px]:max-w-none max-[640px: rounded-b-2xl]"
        onClick={(e) => e.stopPropagation()}
      >
        <style>
          {`
            @keyframes tgBlockedPopupIn {
              from { 
                opacity: 0; 
                transform: translateY(20px) scale(0.96); 
              }
              to { 
                opacity: 1; 
                transform: translateY(0) scale(1); 
              }
            }

            @keyframes tgBlockedPulse {
              0%, 100% { 
                transform: scale(1);
                opacity: 0.4;
              }
              50% { 
                transform: scale(1.3);
                opacity: 0.8;
              }
            }

            @keyframes tgBlockedRipple {
              0% {
                transform: scale(0.8);
                opacity: 0.6;
              }
              100% {
                transform: scale(1.5);
                opacity: 0;
              }
            }
          `}
        </style>

        {/* Фонові ефекти */}
        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-red-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-orange-500/10 blur-3xl" />

        {/* Кнопка закриття */}
        <button
          type="button"
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/60 transition-all hover:rotate-90 hover:bg-white/10 hover:text-white/90"
          onClick={handleDismiss}
          aria-label="Закрити"
        >
          <X size={18} />
        </button>

        {/* Іконка з анімацією */}
        <div className="relative mx-auto mt-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-red-500/20 to-orange-500/20">
          <div className="absolute inset-0 rounded-full bg-red-500/20 animate-[tgBlockedPulse_2s_ease-in-out_infinite]" />
          <div className="absolute inset-0 rounded-full bg-red-500/30 animate-[tgBlockedRipple_2s_ease-in-out_infinite]" />
          <div className="absolute inset-0 rounded-full bg-red-500/20 animate-[tgBlockedRipple_2s_ease-in-out_infinite_0.7s]" />

          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-orange-500 shadow-lg">
            <AlertTriangle size={32} className="text-white" strokeWidth={2} />
          </div>
        </div>

        {/* Бадж */}
        <div className="relative mt-4 inline-flex items-center gap-2 rounded-full bg-red-500/10 px-4 py-1.5">
          <Shield size={12} className="text-red-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-red-300">
            Важливе повідомлення
          </span>
        </div>

        {/* Заголовок */}
        <h3
          id="blocked-popup-title"
          className="relative mt-3 px-4 text-2xl font-black leading-tight text-white max-[380px]:text-xl"
        >
          Наш Telegram-канал
          <span className="block text-red-400">заблоковано!</span>
        </h3>

        {/* Опис */}
        <p className="relative mx-auto mt-3 max-w-[360px] px-4 text-sm leading-relaxed text-slate-300">
          Попередній канал було заблоковано. Ми створили новий канал, де
          публікуємо{' '}
          <span className="font-semibold text-white">
            свіжі вакансії по Чехії
          </span>
          . Підписуйтесь, щоб не втратити зв'язок!
        </p>

        {/* Переваги нового каналу */}
        <div className="relative mx-4 mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-white/5 p-3 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-1.5 rounded-xl px-2 py-2 text-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <Send size={14} />
            </div>
            <span className="text-[10px] font-semibold text-slate-300">
              Вакансії щодня
            </span>
          </div>
          <div className="flex flex-col items-center gap-1.5 rounded-xl px-2 py-2 text-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <Bell size={14} />
            </div>
            <span className="text-[10px] font-semibold text-slate-300">
              Миттєві сповіщення
            </span>
          </div>
          <div className="flex flex-col items-center gap-1.5 rounded-xl px-2 py-2 text-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <Users size={14} />
            </div>
            <span className="text-[10px] font-semibold text-slate-300">
              Активна спільнота
            </span>
          </div>
        </div>

        {/* Кнопки дій */}
        <div className="relative mt-5 grid gap-2.5 px-4 pb-5 sm:grid-cols-2">
          <button
            type="button"
            className="group flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-bold text-slate-300 transition-all hover:bg-white/10 hover:text-white"
            onClick={handleDismiss}
          >
            <span>Пізніше</span>
          </button>

          <button
            type="button"
            className="group flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#229ED9] to-[#1d8ec3] px-4 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
            onClick={handleJoinNewChannel}
          >
            <Rocket
              size={18}
              className="transition-transform group-hover:rotate-12"
            />
            <span>Перейти в канал</span>
            <ExternalLink size={14} />
          </button>
        </div>

        {/* Додаткова інформація */}
        <div className="relative border-t border-white/10 bg-black/20 px-4 py-3">
          <p className="text-[10px] font-medium text-slate-400">
            Це повідомлення побачать тільки зареєстровані користувачі
          </p>
        </div>
      </div>
    </div>
  );
}
// s
