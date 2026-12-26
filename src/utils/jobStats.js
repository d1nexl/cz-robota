import { FILTERS, filterItems } from './jobFilters.js';
import { parseSalary } from './salary.js';

export const MONTH_HOURS = 168;

const middle = (sorted) => {
  const at = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[at] : (sorted[at - 1] + sorted[at]) / 2;
};

// Ставка за годину. Місячну зарплату ділимо на 168 годин.
// Одиницю беремо за сумою: в оголошеннях трапляється «30 000 за годину» і «200 за місяць».
// Одруківки на кшталт 945 000 на місяць не рахуємо.
export function hourRate(job) {
  const { from, to } = parseSalary(job.salary);
  if (from === null) return null;
  const sum = (from + (to ?? from)) / 2;
  const rate = sum < 1000 ? sum : sum / MONTH_HOURS;
  return rate >= 100 && rate <= 600 ? rate : null;
}

export const ratesOf = (jobs) =>
  jobs
    .map(hourRate)
    .filter((rate) => rate !== null)
    .sort((a, b) => a - b);

// Посередині списку: одна дуже висока ставка не псує картину, як у середньому
export const usualRate = (rates) => (rates.length ? middle(rates) : null);

export const BINS = { from: 130, to: 300, step: 10 };

export function rateBins(rates) {
  const { from, to, step } = BINS;
  const bins = Array.from({ length: (to - from) / step }, (_, i) => ({ from: from + i * step, count: 0 }));
  rates.forEach((rate) => {
    const at = Math.floor((rate - from) / step);
    bins[Math.max(0, Math.min(bins.length - 1, at))].count += 1;
  });
  return bins;
}

const ENOUGH = 5;

// Звичайна ставка для кожного міста або галузі, від більшої до меншої
export function compareRates(jobs, key) {
  const group = FILTERS.vacancy.groups.find((item) => item.key === key);
  return group.options
    .filter(([id]) => id !== 'other')
    .map(([id, label]) => {
      const list = jobs.filter((job) => group.test(job, id));
      const rates = ratesOf(list);
      return { id, label, count: list.length, rate: rates.length >= ENOUGH ? usualRate(rates) : null };
    })
    .filter(({ rate }) => rate)
    .sort((a, b) => b.rate - a.rate);
}

export const countWith = (jobs, filters, patch) => filterItems('vacancy', jobs, { ...filters, ...patch }).length;
