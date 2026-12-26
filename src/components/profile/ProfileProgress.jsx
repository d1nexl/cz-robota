import { Plus } from 'lucide-react';
import { card } from '../detail/parts';

const R = 34;
const LENGTH = 2 * Math.PI * R;

// Чого ще бракує у своєму профілі. Зникає, коли все заповнено.
// steps: { label, done, onClick }
function ProfileProgress({ steps, className = '' }) {
  const missing = steps.filter((step) => !step.done);
  if (!missing.length) return null;
  const share = 1 - missing.length / steps.length;

  return (
    <section className={`deep-panel !text-white ${card} ${className}`}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 sm:gap-x-5">
        <div className="relative h-[76px] w-[76px] sm:row-span-2 sm:h-[88px] sm:w-[88px]">
          <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="44" cy="44" r={R} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="9" />
            {share > 0 && (
              <circle
                cx="44"
                cy="44"
                r={R}
                fill="none"
                stroke="#FFD75E"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={`${LENGTH * share} ${LENGTH}`}
                className="transition-[stroke-dasharray] duration-700"
              />
            )}
          </svg>
          <span className="absolute inset-0 grid place-items-center text-lg font-bold">
            {Math.round(share * 100)}%
          </span>
        </div>
        <div className="min-w-0">
          <h2 className="text-[21px] font-bold leading-tight tracking-[-0.02em]">
            Заповніть профіль
          </h2>
          <p className="mt-1 text-base leading-snug text-[#D5F5EA]">
            Так вам швидше відповідатимуть
          </p>
        </div>
        <div className="mt-3.5 flex flex-wrap gap-2 max-sm:col-span-2">
          {missing.map(({ label, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className="press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/15 pl-3 pr-4 text-[15px] font-semibold transition hover:-translate-y-0.5 hover:bg-white hover:text-emerald-800"
            >
              <Plus size={17} strokeWidth={2.4} />
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ProfileProgress;
