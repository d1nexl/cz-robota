import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { dateRange, toDate } from '../../utils/gigDates';
import { plural } from '../../utils/plural';

const WEEK = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const pad = (n) => String(n).padStart(2, '0');
const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

// Календар на один місяць: перший дотик ставить день, другий розтягує до проміжку
function DateRangePicker({ start, end, onChange }) {
  const now = new Date();
  const today = key(now.getFullYear(), now.getMonth(), now.getDate());
  const [month, setMonth] = useState(() => {
    const from = toDate(start) || now;
    return new Date(from.getFullYear(), from.getMonth(), 1);
  });
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = (month.getDay() + 6) % 7;
  const total = new Date(year, index + 1, 0).getDate();
  const isCurrent = year === now.getFullYear() && index === now.getMonth();

  const pick = (day) => {
    if (start && start === end && day > start) onChange(start, day);
    else onChange(day, day);
  };
  const days = start ? Math.round((new Date(end) - new Date(start)) / 86400000) + 1 : 0;

  const arrow =
    'press grid h-11 w-11 place-items-center rounded-full bg-white text-emerald-800 transition hover:bg-[#D5F6E9] disabled:opacity-35 disabled:hover:bg-white';

  return (
    <div className="rounded-[24px] bg-[#F2FAF7] p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Попередній місяць"
          disabled={isCurrent}
          onClick={() => setMonth(new Date(year, index - 1, 1))}
          className={arrow}
        >
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite" className="text-[17px] font-semibold first-letter:uppercase">
          {month.toLocaleDateString('uk-UA', { month: 'long' })} {year}
        </span>
        <button
          type="button"
          aria-label="Наступний місяць"
          onClick={() => setMonth(new Date(year, index + 1, 1))}
          className={arrow}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center">
        {WEEK.map((name) => (
          <span key={name} className="py-1.5 text-sm text-[#48655C]">
            {name}
          </span>
        ))}
        {Array.from({ length: total }, (_, i) => {
          const day = key(year, index, i + 1);
          const edge = day === start || day === end;
          const inside = start && day > start && day < end;
          const strip =
            start !== end && day === start
              ? 'rounded-l-full bg-[#CFF3E5]'
              : start !== end && day === end
                ? 'rounded-r-full bg-[#CFF3E5]'
                : inside
                  ? 'bg-[#CFF3E5]'
                  : '';
          return (
            <span
              key={day}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className={`my-0.5 grid place-items-center ${strip}`}
            >
              <button
                type="button"
                disabled={day < today}
                aria-pressed={edge || Boolean(inside)}
                aria-label={new Date(year, index, i + 1).toLocaleDateString('uk-UA', {
                  day: 'numeric',
                  month: 'long',
                })}
                onClick={() => pick(day)}
                className={`press grid h-11 w-11 max-w-full place-items-center rounded-full text-base transition disabled:text-[#A5B9B2] ${
                  edge
                    ? 'bg-emerald-700 font-bold text-white'
                    : `font-medium enabled:hover:bg-[#BFEEDC] ${day === today ? 'ring-2 ring-inset ring-[#7FDDBB]' : ''}`
                }`}
              >
                {i + 1}
              </button>
            </span>
          );
        })}
      </div>

      <p className="mt-2 px-1 text-[15px] text-[#48655C]" aria-live="polite">
        {start ? (
          <>
            <span className="font-semibold text-ink">{dateRange(toDate(start), toDate(end))}</span>
            {days > 1
              ? `, ${days} ${plural(days, 'день', 'дні', 'днів')}`
              : '. Якщо кілька днів, натисніть ще й останній'}
          </>
        ) : (
          'Натисніть на перший день роботи'
        )}
      </p>
    </div>
  );
}

export default DateRangePicker;
