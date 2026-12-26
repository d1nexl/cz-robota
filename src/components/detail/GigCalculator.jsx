import { useState } from 'react';
import { Slider } from '../SalaryCalculator';
import { formatKc } from '../../utils/salary';
import { plural } from '../../utils/plural';

// Скільки вийде за всю фушку з погодинною оплатою
function GigCalculator({ rate, days: initialDays }) {
  const [hours, setHours] = useState(8);
  const [days, setDays] = useState(initialDays);

  return (
    <section className="deep-panel rounded-[28px] p-6 text-base text-white sm:p-7">
      <h2 className="text-xl font-semibold leading-snug">Скільки вийде за фушку?</h2>
      <output className="mt-2 block whitespace-nowrap font-display text-[34px] font-bold leading-tight tracking-[-0.045em] text-[#FFE08A] sm:text-[40px]">
        {formatKc(rate * hours * days)}
      </output>
      <div className="mt-4 space-y-3">
        <Slider label="Годин на день" value={hours} display={hours} onChange={setHours} min={1} max={14} step={1} />
        <Slider
          label="Скільки днів"
          value={days}
          display={days}
          onChange={setDays}
          min={1}
          max={Math.max(14, initialDays)}
          step={1}
        />
      </div>
      <p className="mt-3 border-t border-white/20 pt-4 text-[15px] text-[#D5F5EA]">
        {formatKc(rate)} за годину, {hours * days} {plural(hours * days, 'година', 'години', 'годин')} роботи
      </p>
    </section>
  );
}

export default GigCalculator;
