// Зарплата «на руки» на HPP: соціальне 7,1%, медичне 4,5%, податок 15% мінус знижка 2 570 Kč
// (вона діє, якщо підписати prohlášení poplatníka daně). Без дітей та інших знижок.
// Звірено 26.12.2026 для 2026 і 2027 років. Для інших років повертаємо null, поки не перевірять ставки
const YEARS = [2026, 2027];
const LIMIT = 140000; // вище починається податок 23%

export function netPay(gross) {
  if (!YEARS.includes(new Date().getFullYear()) || !(gross >= 5000) || gross > LIMIT) return null;
  const social = Math.ceil(gross * 0.071);
  const health = Math.ceil(gross * 0.045);
  const tax = Math.max(0, Math.ceil(gross / 100) * 15 - 2570);
  return { net: Math.round(gross - social - health - tax), social, health, tax };
}
