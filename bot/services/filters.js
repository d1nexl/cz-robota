// Фільтри бота: варіанти, підписи й перевірка, чи підходить вакансія.
// У базі (telegram_subscriptions) лишаються ті самі значення, що й раніше: «Прага», «Склад», provide…

export const CITIES = [
  { id: 'praha', saved: 'Прага', label: 'Прага', words: ['praha', 'prague', 'praga', 'прага'] },
  { id: 'brno', saved: 'Брно', label: 'Брно', words: ['brno', 'брно'] },
  { id: 'plzen', saved: 'Плзень', label: 'Пльзень', words: ['plzen', 'pilsen', 'пльзень', 'плзень'] },
  { id: 'ostrava', saved: 'Острава', label: 'Острава', words: ['ostrava', 'острава'] },
  { id: 'liberec', saved: 'Ліберець', label: 'Ліберець', words: ['liberec', 'ліберец', 'либерец'] },
  { id: 'olomouc', saved: 'Оломоуць', label: 'Оломоуць', words: ['olomouc', 'оломоуц'] },
  { id: 'pardubice', saved: 'Пардубіце', label: 'Пардубіце', words: ['pardubice', 'пардубіц', 'пардубиц'] },
  { id: 'hradec', saved: 'Градець-Кралове', label: 'Градець-Кралове', words: ['hradec kralove', 'градець', 'градец'] },
  { id: 'ceske', saved: 'Чеські Будейовиці', label: 'Чеські Будейовиці', words: ['ceske budejovice', 'будейов', 'будеёв'] },
  { id: 'mlada', saved: 'Млада Болеслав', label: 'Млада Болеслав', words: ['mlada boleslav', 'болеслав'] },
  { id: 'rakovnik', saved: 'Раковнік', label: 'Раковнік', words: ['rakovnik', 'раковн'] },
  { id: 'kladno', saved: 'Кладно', label: 'Кладно', words: ['kladno', 'кладно'] },
];

export const INDUSTRIES = [
  { id: 'zavod', saved: 'Завод', label: 'Завод', words: ['zavod', 'vyroba'] },
  { id: 'sklad', saved: 'Склад', label: 'Склад', words: ['sklad', 'logistika'] },
  { id: 'budivn', saved: 'Будівництво', label: 'Будівництво', words: ['budivn', 'budivnyctvo'] },
  { id: 'pryb', saved: 'Прибирання', label: 'Прибирання', words: ['pryb'] },
  { id: 'vodiy', saved: 'Водій', label: 'Водій', words: ['vodiy', 'driver', 'ridic'] },
  { id: 'kuhnia', saved: 'Кухня', label: 'Кухня', words: ['kuhnia', 'kuchnya', 'restoran'] },
  { id: 'office', saved: 'Офіс', label: 'Офіс', words: ['office', 'ofis'] },
];

const HOUSING = [
  { id: 'provide', saved: 'provide', label: 'З житлом' },
  { id: 'help', saved: 'help', label: 'З житлом або допоможуть знайти' },
  { id: 'not', saved: 'not', label: 'Без житла' },
];

const SALARY = [140, 160, 180, 200].map((sum) => ({
  id: String(sum),
  saved: sum,
  label: `від ${sum} Kč за годину`,
  short: `від ${sum} Kč`,
}));

// Порядок такий самий, як у меню
export const FILTERS = {
  city: { icon: '📍', any: 'Вся Чехія', ask: 'Де шукаєте роботу?', options: CITIES },
  industry: { icon: '🏭', any: 'Будь-яка робота', ask: 'Яка робота цікавить?', options: INDUSTRIES },
  housing: { icon: '🏠', any: 'Житло не важливо', ask: 'Чи потрібне житло?', options: HOUSING },
  salary_min: { icon: '💰', any: 'Будь-яка зарплата', ask: 'Яка зарплата вас влаштує?', options: SALARY },
};

// Ці три просто вмикаються й вимикаються
export const TOGGLES = {
  couples: { icon: '👫', label: 'Для пар' },
  advances: { icon: '💸', label: 'З авансами' },
  medical_insurance: { icon: '🏥', label: 'З медстраховкою' },
};

export const optionOf = (key, saved) =>
  FILTERS[key].options.find((option) => String(option.saved) === String(saved ?? '')) || null;

export const valueLabel = (key, saved, short = false) => {
  if (saved === null || saved === undefined || saved === '') return FILTERS[key].any;
  const option = optionOf(key, saved);
  return (short && option?.short) || option?.label || String(saved);
};

export const EMPTY = {
  city: null,
  industry: null,
  housing: null,
  salary_min: null,
  couples: null,
  advances: null,
  medical_insurance: null,
};

// «Plzeň», «Plzen» і «Пльзень    .» мають збігатись. \b у JS не працює з кирилицею, тому порівнюємо частини слів
const plain = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const cityFits = (wanted, city) => {
  if (!wanted) return true;
  const words = optionOf('city', wanted)?.words || [wanted];
  const place = plain(city);
  return words.some((word) => place.includes(plain(word)));
};

const industryFits = (wanted, industry) => {
  if (!wanted) return true;
  const option = optionOf('industry', wanted);
  const value = plain(industry);
  return option ? option.words.includes(value) || value === plain(option.saved) : value === plain(wanted);
};

const housingFits = (wanted, housing) =>
  !wanted || housing === wanted || (wanted === 'help' && housing === 'provide');

export function parseSalary(salary) {
  const clean = String(salary ?? '')
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/(\d)[\s\u00a0]+(?=\d{3}(?!\d))/g, '$1');
  const [, first, second] = clean.match(/(\d+)(?:\s*-\s*(\d+))?/) || [];
  if (!first || /€|eur|\$|usd/.test(clean)) return null;
  const from = Number(first);
  return { from, to: second ? Number(second) : null, hourly: from < 3000 };
}

// Місячну зарплату порівнюємо з погодинною: 168 годин на місяць
const salaryFits = (wanted, salary) => {
  if (!wanted) return true;
  const pay = parseSalary(salary);
  return Boolean(pay) && (pay.hourly ? pay.from : pay.from / 168) >= Number(wanted);
};

// Раніше «Ні» у цих питаннях відсікало майже всі вакансії, тому враховуємо лише «Так»
const toggleFits = (wanted, value) => wanted !== true || value === true;

export const fits = (filters, job) =>
  cityFits(filters.city, job.city) &&
  industryFits(filters.industry, job.industry) &&
  housingFits(filters.housing, job.housing) &&
  salaryFits(filters.salary_min, job.salary) &&
  Object.keys(TOGGLES).every((key) => toggleFits(filters[key], job[key]));
