import { useState } from 'react';
import { formatKc } from '../utils/salary';

export function Slider({ label, value, display, onChange, min, max, step }) {
  return (
    <label className="block">
      <span className="flex justify-between gap-3">
        <span>{label}</span>
        <span className="font-semibold">{display}</span>
      </span>
      <input
        type="range"
        className="calc-range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

// Скільки лишиться після оплати житла.
// monthly — фіксована місячна зарплата (тоді повзунки годин не потрібні),
// showRate — дозволити змінювати ставку, rent — ціна житла на місяць (0 — без рядка житла).
function SalaryCalculator({
  rate: initialRate = 180,
  monthly = null,
  rent = 6500,
  showRate = true,
  className = '',
}) {
  const [rate, setRate] = useState(initialRate);
  const [hours, setHours] = useState(168);
  const [withRent, setWithRent] = useState(true);

  const gross = monthly ?? rate * hours;
  const left = gross - (rent && withRent ? rent : 0);

  return (
    <section
      className={`deep-panel flex flex-col justify-between gap-4 rounded-[28px] p-6 text-base text-white sm:p-7 ${className}`}
    >
      <div>
        <h2 className="text-xl font-semibold leading-snug">
          Скільки залишиться за місяць?
        </h2>
        <output className="mt-2 block whitespace-nowrap font-display text-[34px] font-bold leading-tight tracking-[-0.045em] text-[#FFE08A] sm:text-[40px]">
          {formatKc(left)}
        </output>
      </div>

      {showRate && monthly === null && (
        <p className="leading-normal text-[#D5F5EA]">
          Порахуйте зарплату одразу з житлом, щоб чесно порівняти вакансії.
        </p>
      )}

      <div className="space-y-3">
        {showRate && monthly === null && (
          <Slider
            label="Ставка за годину"
            value={rate}
            display={formatKc(rate)}
            onChange={setRate}
            min={120}
            max={320}
            step={5}
          />
        )}
        {monthly === null && (
          <Slider
            label="Годин на місяць"
            value={hours}
            display={hours}
            onChange={setHours}
            min={80}
            max={240}
            step={4}
          />
        )}
        {rent > 0 && (
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
            <span className="flex items-center gap-2.5">
              <input
                type="checkbox"
                className="h-[22px] w-[22px] accent-[#FFD75E]"
                checked={withRent}
                onChange={(e) => setWithRent(e.target.checked)}
              />
              Житло
            </span>
            <span>{formatKc(rent)}</span>
          </label>
        )}
      </div>

      <div>
        <div className="flex justify-between gap-3 border-t border-white/20 pt-4">
          <span>Разом зароблено</span>
          <span className="font-semibold">{formatKc(gross)}</span>
        </div>
        <p className="mt-3 text-sm leading-normal text-[#D5F5EA]">
          Без урахування податків і страховки.
        </p>
      </div>
    </section>
  );
}

export default SalaryCalculator;
