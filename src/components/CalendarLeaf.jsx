import { CalendarDays } from 'lucide-react';

const SIZE = {
  md: { box: 'w-[54px] rounded-2xl', month: 'py-1 text-[12px]', day: 'py-1.5 text-[22px]', empty: 'h-[50px]' },
  lg: { box: 'w-[72px] rounded-[20px]', month: 'py-1.5 text-[14px]', day: 'py-2 text-[31px]', empty: 'h-[68px]' },
};

// Для підробітку головне день, тому замість іконки листок календаря
function CalendarLeaf({ date, size = 'md', className = '' }) {
  const look = SIZE[size];
  return (
    <span
      className={`block shrink-0 overflow-hidden bg-[#FFF1D6] text-center leading-none ${look.box} ${className}`}
    >
      {date ? (
        <>
          <span className={`block bg-[#C9561F] font-semibold text-white ${look.month}`}>
            {date.toLocaleDateString('uk-UA', { month: 'short' }).replace('.', '')}
          </span>
          <span className={`block font-bold text-[#7A2E0B] ${look.day}`}>{date.getDate()}</span>
        </>
      ) : (
        <span className={`grid place-items-center text-[#9A3412] ${look.empty}`}>
          <CalendarDays size={26} strokeWidth={1.8} />
        </span>
      )}
    </span>
  );
}

export default CalendarLeaf;
