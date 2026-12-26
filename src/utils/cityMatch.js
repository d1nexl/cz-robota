// Міста пишуть по-різному (Praha, Прага, Prague), тут вони зводяться до одного id
const CITY_NAMES = {
  praha: 'Praha',
  brno: 'Brno',
  plzen: 'Plzeň',
  ostrava: 'Ostrava',
  mlada: 'Mladá Boleslav',
  liberec: 'Liberec',
  olomouc: 'Olomouc',
  ceske: 'České Budějovice',
  hradec: 'Hradec Králové',
};

const ID_BY_NAME = Object.fromEntries(
  Object.entries(CITY_NAMES).map(([id, name]) => [name, id]),
);

const normalizeFallbackCity = (value = '') =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,/\\;:_|()[\]{}]+/g, ' ')
    .replace(/[-–—]+/g, ' ')
    .replace(/\bčr\b/g, 'cesko')
    .replace(/\bcz\b/g, 'cesko')
    .replace(/\bceska republika\b/g, 'cesko')
    .replace(/\bchehiya\b/g, 'cesko')
    .replace(/\bchexiya\b/g, 'cesko')
    .replace(/\bokres\b/g, ' ')
    .replace(/\bokoli\b/g, ' ')
    .replace(/\bokolice\b/g, ' ')
    .replace(/\bbilya\b/g, ' ')
    .replace(/\bnear\b/g, ' ')
    .replace(/\bmesto\b/g, ' mesto ')
    .replace(/\s+/g, ' ')
    .trim();

const fallbackNormalizeToCanonical = (city) => {
  const normalized = normalizeFallbackCity(city);
  if (!normalized) return null;

  if (
    normalized.includes('praha') ||
    normalized.includes('prague') ||
    normalized.includes('praga') ||
    normalized.includes('прага')
  ) {
    return 'Praha';
  }

  if (normalized.includes('brno') || normalized.includes('брно')) {
    return 'Brno';
  }

  if (
    normalized.includes('plzen') ||
    normalized.includes('pilsen') ||
    normalized.includes('plzen mesto') ||
    normalized.includes('пльзень') ||
    normalized.includes('плзень')
  ) {
    return 'Plzeň';
  }

  if (normalized.includes('ostrava') || normalized.includes('острава')) {
    return 'Ostrava';
  }

  if (
    normalized.includes('mlada boleslav') ||
    normalized.includes('млада болеслав')
  ) {
    return 'Mladá Boleslav';
  }

  if (normalized.includes('liberec') || normalized.includes('ліберець')) {
    return 'Liberec';
  }

  if (normalized.includes('olomouc') || normalized.includes('оломоуц')) {
    return 'Olomouc';
  }

  if (
    normalized.includes('ceske budejovice') ||
    normalized.includes('budejovice') ||
    normalized.includes('будейовіце')
  ) {
    return 'České Budějovice';
  }

  if (
    normalized.includes('hradec kralove') ||
    normalized.includes('градец')
  ) {
    return 'Hradec Králové';
  }

  return normalized || null;
};

// id міста з фільтра, 'other' для решти, null якщо міста немає
export function jobCityId(job) {
  const name = fallbackNormalizeToCanonical(job?.normalized_city || job?.city || '');
  if (!name) return null;
  return ID_BY_NAME[name] || 'other';
}
