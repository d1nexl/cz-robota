import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Heart,
  Info,
  Mail,
  X,
} from 'lucide-react';

const toastConfig = {
  success: {
    Icon: CheckCircle2,
    iconClass: 'text-emerald-600 bg-emerald-100',
    ringClass: 'ring-emerald-100',
    barClass: 'bg-emerald-500',
  },
  error: {
    Icon: AlertCircle,
    iconClass: 'text-red-600 bg-red-100',
    ringClass: 'ring-red-100',
    barClass: 'bg-red-500',
  },
  warning: {
    Icon: AlertTriangle,
    iconClass: 'text-amber-600 bg-amber-100',
    ringClass: 'ring-amber-100',
    barClass: 'bg-amber-500',
  },
  info: {
    Icon: Info,
    iconClass: 'text-blue-600 bg-blue-100',
    ringClass: 'ring-blue-100',
    barClass: 'bg-blue-500',
  },
  heart: {
    Icon: Heart,
    iconClass: 'text-pink-600 bg-pink-100',
    ringClass: 'ring-pink-100',
    barClass: 'bg-pink-500',
  },
  mail: {
    Icon: Mail,
    iconClass: 'text-violet-600 bg-violet-100',
    ringClass: 'ring-violet-100',
    barClass: 'bg-violet-500',
  },
};

function Toast({ toast, onClose }) {
  const config = toastConfig[toast.type] || toastConfig.success;
  const Icon = config.Icon;

  return (
    <div
      className={[
        'pointer-events-auto relative overflow-hidden rounded-3xl border border-white/70 bg-white/95',
        'px-3.5 py-3 shadow-[0_20px_55px_rgba(15,23,42,0.20)] backdrop-blur-xl',
        'ring-1 transition-all duration-300',
        'animate-[toastEnter_0.28s_ease-out]',
        config.ringClass,
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <div
          className={[
            'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl',
            config.iconClass,
          ].join(' ')}
        >
          <Icon size={21} />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="break-words text-[13.5px] font-extrabold leading-5 text-slate-800 sm:text-sm">
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="Закрити повідомлення"
        >
          <X size={16} />
        </button>
      </div>

      <div className="absolute bottom-0 left-0 h-1 w-full bg-slate-100">
        <div
          className={`h-full ${config.barClass} animate-[toastProgress_4s_linear_forwards]`}
        />
      </div>
    </div>
  );
}

export default Toast;
