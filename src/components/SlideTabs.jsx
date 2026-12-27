import { motion, useReducedMotion } from 'framer-motion';
import Icon3D from './Icon3D';

// Перемикач з 3D-іконками, біла підкладка їде до обраного.
// id: щоб два перемикачі на одній сторінці не ділили підкладку
function SlideTabs({ id: group, label, options, value, onChange, compact = false }) {
  const calm = useReducedMotion();
  const size = compact
    ? 'gap-1 px-1 text-[15px] max-[389px]:flex-col max-[389px]:gap-0 max-[389px]:py-1.5 max-[389px]:!rounded-[20px] sm:gap-1.5 sm:px-3 sm:text-base'
    : 'gap-1.5 pl-2.5 pr-3.5 text-base sm:pl-3.5 sm:pr-5';
  return (
    <div role="group" aria-label={label} className={`flex rounded-full bg-[#DDF3EA] p-1 ${compact ? 'max-[389px]:rounded-[24px]' : ''}`}>
      {options.map(({ id, label: text, icon, count }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`group relative flex min-h-[50px] flex-1 items-center justify-center whitespace-nowrap rounded-full font-semibold transition-colors ${size} ${
              active ? 'text-emerald-800' : 'text-[#2F5247] hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId={calm ? undefined : group}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-0 rounded-[inherit] bg-white shadow-[0_8px_18px_-10px_rgba(4,90,72,0.7)]"
              />
            )}
            <Icon3D name={icon} className={`relative ${compact ? 'h-7 w-7 sm:h-8 sm:w-8' : 'h-8 w-8'}`} />
            <span className="relative">{text}</span>
            {count > 0 && (
              <span className="relative hidden rounded-full bg-[#CDEEE0] px-2 py-0.5 text-sm tabular-nums text-emerald-800 md:inline">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default SlideTabs;
