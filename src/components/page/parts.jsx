import { motion, useReducedMotion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import Icon3D from '../Icon3D';
import { mainButton } from '../profile/ProfileText';
import { useAuth } from '../contexts/AuthContext';

// Не даємо назві сайту розірватись на дефісі
const keepName = (text) => (typeof text === 'string' ? text.replaceAll('Robota-CZ', 'Robota-\u2060CZ') : text);

// Однакова основа для сторінок акаунта: обране, вакансії, відгуки, кандидати
export function Page({ title, text, image, children }) {
  return (
    <main className="mx-auto min-h-[80vh] w-full max-w-[1232px] px-4 pb-14 pt-12 text-ink sm:px-6 sm:pt-14">
      <header className="account-head relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 overflow-hidden rounded-[28px] p-6 sm:rounded-[32px] sm:p-9">
        <h1 className="col-span-2 text-[clamp(27px,8.4vw,34px)] font-bold leading-[1.08] tracking-[-0.03em] sm:col-span-1 sm:self-end sm:text-[clamp(34px,5vw,48px)]">{title}</h1>
        <p className="mt-2 max-w-[52ch] text-[17px] [text-wrap:balance] leading-snug text-[#1E4A3E] sm:self-start">{keepName(text)}</p>
        {image && (
          <Icon3D
            name={image}
            className="page-icon h-[84px] w-[84px] sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:h-[130px] sm:w-[130px]"
          />
        )}
      </header>
      {children}
    </main>
  );
}

export function PageEmpty({ image, title, text, action, onAction, children }) {
  return (
    <div className="grid justify-items-center px-4 py-10 text-center sm:py-16">
      <Icon3D name={image} className="page-icon h-[140px] w-[140px] sm:h-[170px] sm:w-[170px]" />
      <h2 className="mt-7 text-[26px] font-bold leading-tight tracking-[-0.02em]">{title}</h2>
      <p className="mb-6 mt-2 max-w-[420px] text-[17px] leading-relaxed text-[#48655C]">{text}</p>
      {action && (
        <button type="button" onClick={onAction} className={mainButton}>
          {action}
        </button>
      )}
      {children}
    </div>
  );
}

export function PageLogin({ image, text }) {
  const { setIsLoginOpen } = useAuth();
  return (
    <PageEmpty
      image={image}
      title="Увійдіть в акаунт"
      text={text}
      action="Увійти"
      onAction={() => setIsLoginOpen(true)}
    />
  );
}

export function PageError({ onRetry }) {
  return (
    <PageEmpty
      image="alert"
      title="Не вдалося завантажити"
      text="Перевірте інтернет і спробуйте ще раз."
      action="Спробувати ще раз"
      onAction={onRetry}
    />
  );
}

export function PageSkeleton({ count = 4 }) {
  return (
    <div aria-label="Завантажуємо" role="status" className="mt-6 grid gap-[18px] lg:grid-cols-2">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton h-[250px] rounded-[28px]" />
      ))}
    </div>
  );
}

// Вкладки з кількістю. Порожні вкладки не показуємо
export function Tabs({ label, options, value, onChange }) {
  const calm = useReducedMotion();
  return (
    <div
      role="group"
      aria-label={label}
      className="scroll-row -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {options
        .filter(({ id, count }) => count > 0 || id === value || id === 'all')
        .map(({ id, label: text, icon, count }) => {
          const active = value === id;
          return (
            <motion.button
              key={id}
              layout={!calm}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(id)}
              className={`quick-chip group press ${icon ? '' : '!pl-5'}`}
            >
              {icon && <Icon3D name={icon} className="h-[30px] w-[30px]" />}
              {text}
              <span className="choice__hint tabular-nums">{count}</span>
            </motion.button>
          );
        })}
    </div>
  );
}

export function SearchField({ label, placeholder, value, onChange, className = '' }) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <Search size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-emerald-700" />
      <input
        type="text"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-[54px] w-full rounded-full border-2 border-transparent bg-white pl-[50px] pr-14 text-base font-medium shadow-[0_10px_30px_-18px_rgba(4,90,72,0.5)] outline-none transition placeholder:font-normal placeholder:text-[#5F7A72] focus:border-[#34D399]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Очистити пошук"
          className="close-btn absolute right-1.5 top-[5px] grid h-11 w-11 place-items-center rounded-full"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}

// Повідомлення з листування: своє праворуч, чуже ліворуч
export function Bubble({ who, date, own = false, children }) {
  return (
    <div className={`max-w-[92%] ${own ? 'justify-self-end' : 'justify-self-start'}`}>
      <p className={`mb-1 px-1 text-sm text-[#48655C] ${own ? 'text-right' : ''}`}>
        {who}
        {date && `, ${date.toLowerCase()}`}
      </p>
      <p
        className={`whitespace-pre-wrap rounded-[22px] px-4 py-3 text-base leading-relaxed [overflow-wrap:anywhere] ${
          own ? 'rounded-br-[6px] bg-[#DDF7EC]' : 'rounded-bl-[6px] bg-[#E4F1FD]'
        }`}
      >
        {children}
      </p>
    </div>
  );
}
