// Скільки разів одна людина може звернутись до ШІ за 10 хвилин
const WINDOW = 10 * 60 * 1000;

export function limiter(perPerson) {
  const visits = new Map();
  return (req) => {
    const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
    const now = Date.now();
    if (visits.size > 5000) visits.clear();
    const recent = (visits.get(ip) || []).filter((time) => now - time < WINDOW);
    recent.push(now);
    visits.set(ip, recent);
    return recent.length > perPerson;
  };
}
