import Icon3D from './Icon3D';
import { isWinter, setSnow, useSnow } from '../utils/winter';

// Кругла кнопка внизу ліворуч на комп'ютері
export function SnowButton() {
  const on = useSnow();
  if (!isWinter) return null;
  const label = on ? 'Вимкнути сніг' : 'Увімкнути сніг';
  return (
    <button
      type="button"
      onClick={() => setSnow(!on)}
      aria-pressed={on}
      aria-label="Сніг"
      className="snow-btn group press"
    >
      <Icon3D name="flake" className={`h-9 w-9 transition duration-300 ${on ? '' : 'opacity-45 grayscale'}`} />
      <span className="snow-btn__label">{label}</span>
    </button>
  );
}

// Рядок у меню на телефоні
export function SnowRow() {
  const on = useSnow();
  if (!isWinter) return null;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setSnow(!on)}
      className="group press flex min-h-[64px] w-full items-center gap-3 rounded-[20px] bg-[#EAF5FD] px-3.5 text-left transition hover:bg-[#DDF0FE]"
    >
      <Icon3D name="flake" className={`h-10 w-10 ${on ? '' : 'grayscale'}`} />
      <span className="flex-1 text-base font-semibold">Сніг на сайті</span>
      <span
        aria-hidden="true"
        className={`h-8 w-[54px] shrink-0 rounded-full p-1 transition-colors duration-300 ${on ? 'bg-emerald-700' : 'bg-[#B9D3CA]'}`}
      >
        <span
          className={`block h-6 w-6 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] ${on ? 'translate-x-[22px]' : ''}`}
        />
      </span>
    </button>
  );
}
