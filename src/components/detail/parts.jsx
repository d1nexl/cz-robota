export const card =
  'min-w-0 rounded-[28px] bg-white p-5 text-ink shadow-[0_10px_30px_-18px_rgba(4,90,72,0.35)] sm:p-7';

export function SectionTitle({ children }) {
  return (
    <h2 className="mb-4 text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
      {children}
    </h2>
  );
}

// Кругла кнопка дії вгорі обкладинки: зберегти, поділитись, поскаржитись
export function CoverButton({ label, onClick, pressed, danger = false, className = '', children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`press grid h-11 w-11 place-items-center rounded-full bg-white/90 shadow-[0_8px_20px_-10px_rgba(4,60,60,0.7)] transition hover:scale-110 hover:bg-white sm:h-12 sm:w-12 ${
        pressed ? 'text-rose-600' : 'text-[#28503F]'
      } ${danger ? 'hover:text-rose-600' : 'hover:text-emerald-700'} ${className}`}
    >
      {children}
    </button>
  );
}

const SURFACE = {
  strong: 'deep-panel text-white',
  good: 'bg-[#DDF7EC]',
  plain: 'bg-[#F2FAF7]',
  off: 'bg-[#F1F4F3]',
};
const ICON = {
  strong: 'bg-white/15 text-[#FFE08A]',
  good: 'bg-white text-emerald-700',
  plain: 'bg-white text-emerald-700',
  off: 'bg-white text-[#6B807A]',
};

// Ширини підбираємо так, щоб останній ряд не лишався з дірками
function spans(list) {
  const lead = list[0].wide ? 1 : 0;
  const rest = list.length - lead;
  return list.map((_, i) => {
    const phone = (lead && i === 0) || (rest % 2 && i === list.length - 1) ? 'col-span-2' : '';
    if (lead && i === 0) return `${phone} ${rest % 3 === 1 ? 'sm:col-span-4' : 'sm:col-span-6'}`;
    const fromEnd = list.length - i;
    if (rest % 3 === 2 && fromEnd <= 2) return `${phone} sm:col-span-3`;
    if (!lead && rest % 3 === 1 && fromEnd <= (rest === 1 ? 1 : 4)) {
      return `${phone} ${rest === 1 ? 'sm:col-span-6' : 'sm:col-span-3'}`;
    }
    return `${phone} sm:col-span-2`;
  });
}

// Умови плитками. items: { icon, label, value, look, wide }, wide лише в першої
export function Facts({ items }) {
  const list = items.filter((item) => item?.value);
  if (!list.length) return null;
  const span = spans(list);

  return (
    <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-6 sm:gap-3">
      {list.map(({ icon: Icon, label, value, look = 'plain', wide }, i) => (
        <div
          key={label}
          className={`fact group flex min-w-0 flex-col justify-between gap-4 rounded-[22px] p-4 ${SURFACE[look]} ${span[i]}`}
        >
          <span
            className={`grid h-11 w-11 place-items-center rounded-[15px] transition-transform duration-500 ease-[cubic-bezier(0.3,1.7,0.5,1)] group-hover:-rotate-6 group-hover:scale-110 ${ICON[look]}`}
          >
            <Icon size={21} strokeWidth={1.9} />
          </span>
          <div className="min-w-0 leading-snug">
            <dt className={`text-sm ${look === 'strong' ? 'text-[#D5F5EA]' : 'text-[#48655C]'}`}>
              {label}
            </dt>
            <dd
              className={`mt-0.5 break-words font-semibold ${wide ? 'text-xl sm:text-[23px]' : 'text-base sm:text-[17px]'} ${
                look === 'off' ? 'text-[#48655C]' : ''
              }`}
            >
              {value}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function Tags({ tags }) {
  if (!tags?.length) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li
          key={tag}
          className="max-w-full break-words rounded-[18px] bg-[#DDF7EC] px-3.5 py-2 text-[15px] font-medium leading-snug transition-colors hover:bg-[#C5F3E4]"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}
