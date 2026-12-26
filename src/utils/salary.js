// Розбір зарплати з тексту оголошення: "35355-39355 Kč/міс", "180 Kč/год" тощо.
const group = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

export const formatKc = (n) => `${group(Math.round(n))} Kč`;

export function parseSalary(salary) {
  const raw = String(salary ?? '').trim();
  const clean = raw
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/(\d)[\s\u00a0]+(?=\d{3}(?!\d))/g, '$1');
  const match = clean.match(/(\d+)(?:\s*-\s*(\d+))?/);
  if (!match) return { raw, from: null, to: null, unit: null };

  const from = Number(match[1]);
  const to = match[2] ? Number(match[2]) : null;

  let unit = null;
  if (/год|hod|hour|\/h/.test(clean)) unit = 'hour';
  else if (/міс|měs|mes|month/.test(clean)) unit = 'month';
  else if (from >= 80 && from <= 500) unit = 'hour';
  else if (from >= 10000) unit = 'month';

  // Іншу валюту чи незрозумілий текст показуємо як є
  if (/€|eur|\$|usd/.test(clean) || !unit) {
    return { raw, from: null, to: null, unit: null };
  }
  return { raw, from, to, unit };
}

// { amount: '35 355–39 355 Kč', period: 'за місяць' }
export function salaryParts(salary) {
  const { raw, from, to, unit } = parseSalary(salary);
  if (from === null) return { amount: raw, period: '' };
  // 30 000 Kč «за годину» це помилка в оголошенні: суму показуємо, період ні
  const period = unit === 'month' ? 'за місяць' : from < 5000 ? 'за годину' : '';
  return {
    amount: `${group(from)}${to ? `–${group(to)}` : ''} Kč`,
    period,
  };
}

const GIG_PERIOD = { fixed: 'за всю роботу', hour: 'за годину', day: 'за день' };

// Оплата фушки: період беремо з типу оплати, а не вгадуємо за сумою
export function gigPay({ salary, salary_type: type }) {
  const raw = String(salary ?? '').replace(/kč|kc/i, '').trim();
  if (!raw) return { amount: '', period: '' };
  const pretty = raw.replace(/\d{4,}/g, group).replace(/\s*[-–—]\s*/, '–');
  return { amount: `${pretty} Kč`, period: GIG_PERIOD[type] || '' };
}
