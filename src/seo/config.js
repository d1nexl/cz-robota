// src/seo/config.js
import { jobSource, withoutSource } from '../utils/jobSource.js';
import { plural } from '../utils/plural.js';
// Єдине джерело SEO-даних. Використовується:
//  - React-сторінками (JobsListingPage, CityPage, SEOLinks, JobDetail)
//  - src/seo/sitemap.js (живий sitemap у middleware.js і копія під час збірки)
//  - middleware.js (правильні <head>-теги та HTTP-статуси на Vercel)
// Тут не можна використовувати React, import.meta чи window.

export const SITE_URL = 'https://robota-cz.cz';
export const SITE_NAME = 'Robota-CZ';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-cover.jpg`;

// Публічний anon-ключ Supabase (він і так є в клієнтському бандлі).
export const SUPABASE_URL = 'https://grvsddlatmilvljurfsa.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdydnNkZGxhdG1pbHZsanVyZnNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0NjY1NjksImV4cCI6MjA5MTA0MjU2OX0.AK3dwbtGM7Mn1DZqeF6Cr6397DbV6hwhC-AGjOWyTOc';

// Скільки днів вакансія вважається актуальною (для JobPosting і sitemap).
export const JOB_FRESH_DAYS = 90;
// Мінімум вакансій, щоб комбінована сторінка потрапила в sitemap / індекс.
export const MIN_JOBS_FOR_INDEX = 3;

// ========== ПРОФЕСІЇ (поле jobs.industry) ==========
export const PROFESSIONS = {
  sklad: {
    name: 'Склад',
    nameIn: 'на складі',
    industry: 'sklad',
    desc: 'Комплектувальники, водії навантажувачів, приймальники, сортувальники',
  },
  zavod: {
    name: 'Завод',
    nameIn: 'на заводі',
    industry: 'zavod',
    desc: 'Оператори ліній, різноробочі, фасувальники, робота на виробництві',
  },
  budivnytstvo: {
    name: 'Будівництво',
    nameIn: 'на будівництві',
    industry: 'budivn',
    desc: 'Різноробочі, арматурники, бетонники, оздоблювальники',
  },
  prybylnyky: {
    name: 'Прибирання',
    nameIn: 'з прибирання',
    industry: 'pryb',
    desc: 'Прибирання офісів, готелів, клінінг',
  },
  kuhnia: {
    name: 'Кухня',
    nameIn: 'на кухні',
    industry: 'kuhnia',
    desc: 'Кухарі, помічники кухаря, мийники посуду, пекарі',
  },
  vodiy: {
    name: 'Водії',
    nameIn: 'для водіїв',
    industry: 'vodiy',
    desc: 'Водії категорій B, C, CE, курʼєри, доставка',
  },
  office: {
    name: 'Офіс',
    nameIn: 'в офісі',
    industry: 'office',
    desc: 'Адміністративна та офісна робота',
  },
};

// ========== МІСТА ==========
// variants — як місто може бути записане в jobs.city / jobs.normalized_city
export const CITIES = {
  praha: {
    name: 'Прага',
    nameLoc: 'Празі',
    nameCs: 'Praha',
    variants: ['Praha', 'Прага', 'Prague', 'Praga'],
    desc: 'столиця Чехії з найбільшою кількістю вакансій для українців',
  },
  brno: {
    name: 'Брно',
    nameLoc: 'Брно',
    nameCs: 'Brno',
    variants: ['Brno', 'Брно'],
    desc: 'друге найбільше місто Чехії, великий промисловий центр',
  },
  plzen: {
    name: 'Пльзень',
    nameLoc: 'Пльзені',
    nameCs: 'Plzeň',
    variants: ['Plzeň', 'Plzen', 'Пльзень', 'Плзень'],
    desc: 'центр машинобудування та пивоваріння',
  },
  ostrava: {
    name: 'Острава',
    nameLoc: 'Остраві',
    nameCs: 'Ostrava',
    variants: ['Ostrava', 'Острава'],
    desc: 'індустріальне серце Чехії',
  },
  liberec: {
    name: 'Ліберець',
    nameLoc: 'Ліберці',
    nameCs: 'Liberec',
    variants: ['Liberec', 'Ліберець'],
    desc: 'текстильний та машинобудівний центр',
  },
  hradec: {
    name: 'Градець-Кралове',
    nameLoc: 'Градець-Кралове',
    nameCs: 'Hradec Králové',
    variants: ['Hradec Králové', 'Hradec Kralove', 'Градець'],
    desc: 'освітній та логістичний центр',
  },
  olomouc: {
    name: 'Оломоуць',
    nameLoc: 'Оломоуці',
    nameCs: 'Olomouc',
    variants: ['Olomouc', 'Оломоуц'],
    desc: 'історичне місто з розвиненою економікою',
  },
  ceske: {
    name: 'Чеські Будейовиці',
    nameLoc: 'Чеських Будейовицях',
    nameCs: 'České Budějovice',
    variants: ['České Budějovice', 'Ceske Budejovice', 'Будейовіце', 'Будейовиц'],
    desc: 'промисловий центр півдня Чехії',
  },
  mlada: {
    name: 'Млада Болеслав',
    nameLoc: 'Младій Болеславі',
    nameCs: 'Mladá Boleslav',
    variants: ['Mladá Boleslav', 'Mlada Boleslav', 'Болеслав'],
    desc: 'автомобільна столиця Чехії (Škoda Auto)',
  },
  pardubice: {
    name: 'Пардубіце',
    nameLoc: 'Пардубіце',
    nameCs: 'Pardubice',
    variants: ['Pardubice', 'Пардубіце', 'Пардубиці'],
    desc: 'промислове та логістичне місто Східної Чехії',
  },
  usti: {
    name: 'Усті-над-Лабем',
    nameLoc: 'Усті-над-Лабем',
    nameCs: 'Ústí nad Labem',
    variants: ['Ústí nad Labem', 'Usti nad Labem', 'Усті'],
    desc: 'промисловий центр Північної Чехії',
  },
  kladno: {
    name: 'Кладно',
    nameLoc: 'Кладні',
    nameCs: 'Kladno',
    variants: ['Kladno', 'Кладно'],
    desc: 'місто поруч з Прагою з багатьма складами та заводами',
  },
  rakovnik: {
    name: 'Раковнік',
    nameLoc: 'Раковніку',
    nameCs: 'Rakovník',
    variants: ['Rakovník', 'Rakovnik', 'Раковнік', 'Раковник'],
    desc: 'промислове місто Середньочеського краю',
  },
};

// ========== ФІЛЬТРИ (умови роботи) ==========
// field/value — точна відповідність колонці таблиці jobs.
// Кілька значень: підходить будь-яке. «Для всіх» показуємо і жінкам, і чоловікам, як у фільтрах на сайті
export const FILTERS = {
  ubytovani: {
    name: 'з житлом',
    title: 'Робота з житлом',
    field: 'housing',
    value: 'provide',
    desc: 'Вакансії, де роботодавець надає житло',
  },
  'bez-znalosti-ceskogo': {
    name: 'без чеської мови',
    title: 'Робота без знання чеської',
    field: 'language',
    value: 'bez',
    desc: 'Чеська мова не потрібна',
  },
  'bazova-ceska': {
    name: 'з базовою чеською',
    title: 'Робота з базовою чеською',
    field: 'language',
    value: 'bazova',
    desc: 'Достатньо базового знання чеської мови',
  },
  'dlya-par': {
    name: 'для пар',
    title: 'Робота для пар',
    field: 'couples',
    value: true,
    desc: 'Вакансії для сімейних пар, часто з житлом',
  },
  'dlya-cholovikiv': {
    name: 'для чоловіків',
    title: 'Робота для чоловіків',
    field: 'gender_audience',
    value: ['male', 'all'],
    desc: 'Вакансії, на які беруть чоловіків',
  },
  'dlya-zhinok': {
    name: 'для жінок',
    title: 'Робота для жінок',
    field: 'gender_audience',
    value: ['female', 'all'],
    desc: 'Вакансії, на які беруть жінок',
  },
  'bez-poserednykiv': {
    name: 'без посередників',
    title: 'Робота без посередників',
    field: 'work_type',
    value: 'direct',
    desc: 'Вакансії напряму від роботодавця, не через агентство',
  },
  'oficiyne-pracevlashtuvannya': {
    name: 'з офіційним працевлаштуванням',
    title: 'Офіційна робота (HPP)',
    field: 'contract_type',
    value: 'hpp',
    desc: 'Офіційне працевлаштування за трудовим договором HPP',
  },
  'bez-dosvidu': {
    name: 'без досвіду',
    title: 'Робота без досвіду',
    field: 'experience',
    value: 'no',
    desc: 'Досвід роботи не потрібен',
  },
  'ye-avansy': {
    name: 'з авансами',
    title: 'Робота з авансами',
    field: 'advances',
    value: true,
    desc: 'Можливість отримувати аванси',
  },
  medstrahovka: {
    name: 'з медстраховкою',
    title: 'Робота з медичною страховкою',
    field: 'medical_insurance',
    value: true,
    desc: 'Роботодавець оплачує медичне страхування',
  },
};

// Старі адреси → нові (301). Використовується у vercel.json та App.jsx.
export const LEGACY_REDIRECTS = {
  '/category/sklady': '/jobs/sklad',
  '/category/zavody': '/jobs/zavod',
  '/category/budivnytstvo': '/jobs/budivnytstvo',
  '/category/dlya_par': '/jobs/dlya-par',
  '/category/z_zhytlom': '/jobs/ubytovani',
  '/jobs/z-zhytlom': '/jobs/ubytovani',
  '/jobs/virobnictvo': '/jobs/zavod',
  '/jobs/logistika': '/jobs/sklad',
  '/jobs/vip-vakansiyi': '/',
};

// ========== РОЗБІР АДРЕСИ /jobs/... ==========
// Підтримує: /jobs/:a, /jobs/:a/:city, /jobs/:prof/:city/:filter
// де :a — професія або фільтр.
export function parseListingParams(a, city, filter) {
  const result = { profession: null, city: null, filter: null, valid: true };
  if (a) {
    if (PROFESSIONS[a]) result.profession = a;
    else if (FILTERS[a]) result.filter = a;
    else result.valid = false;
  }
  if (city) {
    if (CITIES[city]) result.city = city;
    else result.valid = false;
  }
  if (filter) {
    // третій сегмент дозволений лише після професії
    if (FILTERS[filter] && result.profession && !result.filter) result.filter = filter;
    else result.valid = false;
  }
  return result;
}

export function listingPath({ profession, city, filter }) {
  if (profession && city && filter) return `/jobs/${profession}/${city}/${filter}`;
  if (profession && city) return `/jobs/${profession}/${city}`;
  if (filter && city) return `/jobs/${filter}/${city}`;
  if (profession) return `/jobs/${profession}`;
  if (filter) return `/jobs/${filter}`;
  if (city) return `/city/${city}`;
  return '/';
}

// 1 вакансія, 2 вакансії, 5 вакансій
export function vacanciesWord(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'вакансія';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'вакансії';
  return 'вакансій';
}

const countPhrase = (count) => (count > 0 ? `${count} ${vacanciesWord(count)}` : 'вакансії');

export function listingMeta({ profession, city, filter }, count) {
  const p = profession ? PROFESSIONS[profession] : null;
  const c = city ? CITIES[city] : null;
  const f = filter ? FILTERS[filter] : null;
  let h1;
  if (p) h1 = `Робота ${p.nameIn}`;
  else if (f) h1 = f.title;
  else h1 = 'Робота';
  if (f && p) h1 += ` ${f.name}`;
  h1 += c ? ` в ${c.nameLoc}` : ' в Чехії';

  const title = `${h1} — ${countPhrase(count)} для українців | ${SITE_NAME}`;
  const parts = [];
  parts.push(
    `${count > 0 ? `${count} ${plural(count, 'актуальна вакансія', 'актуальні вакансії', 'актуальних вакансій')}` : 'Актуальні вакансії'}: ${h1.charAt(0).toLowerCase()}${h1.slice(1)}.`,
  );
  if (p) parts.push(`${p.desc}.`);
  if (f) parts.push(`${f.desc}.`);
  parts.push('Зарплата, житло й договір видно одразу. Відгукнутися можна безкоштовно.');
  return { h1, title, description: parts.join(' ') };
}

export function cityMeta(citySlug, count) {
  const c = CITIES[citySlug];
  if (!c) return null;
  const h1 = `Робота в ${c.nameLoc} для українців`;
  return {
    h1,
    // Люди шукають і «робота Прага», і «робота в Празі», тому в заголовку є обидві форми
    title: `Робота ${c.name} — ${countPhrase(count)} в ${c.nameLoc} для українців | ${SITE_NAME}`,
    description: `Робота ${c.name} (${c.nameCs}) для українців: ${countPhrase(count)} в ${c.nameLoc}: склади, заводи, прибирання та інша робота. З житлом, без чеської мови, без посередників, для жінок, чоловіків і пар.`,
  };
}

// ========== ВІДБІР ВАКАНСІЙ ==========
const lower = (s) => String(s || '').toLowerCase();

export function jobMatchesCity(job, citySlug) {
  const c = CITIES[citySlug];
  if (!c) return false;
  const hay = `${lower(job.city)} ${lower(job.normalized_city)}`;
  return c.variants.some((v) => hay.includes(lower(v)));
}

export function jobMatches(job, { profession, city, filter }) {
  if (profession && job.industry !== PROFESSIONS[profession].industry) return false;
  if (filter) {
    const f = FILTERS[filter];
    if (![f.value].flat().includes(job[f.field])) return false;
  }
  if (city && !jobMatchesCity(job, city)) return false;
  return true;
}

// Застосувати ті самі умови до запиту Supabase
export function applyListingQuery(query, { profession, city, filter }) {
  let q = query;
  if (profession) q = q.eq('industry', PROFESSIONS[profession].industry);
  if (filter) q = q.in(FILTERS[filter].field, [FILTERS[filter].value].flat());
  if (city) {
    const ors = CITIES[city].variants
      .flatMap((v) => [`city.ilike."*${v}*"`, `normalized_city.ilike."*${v}*"`])
      .join(',');
    q = q.or(ors);
  }
  return q;
}

// Те саме для REST-запиту (middleware без supabase-js)
export function listingRestParams({ profession, city, filter }) {
  const params = [];
  if (profession) params.push(`industry=eq.${encodeURIComponent(PROFESSIONS[profession].industry)}`);
  if (filter) params.push(`${FILTERS[filter].field}=in.(${[FILTERS[filter].value].flat().join(',')})`);
  if (city) {
    const ors = CITIES[city].variants
      .flatMap((v) => [`city.ilike."*${v}*"`, `normalized_city.ilike."*${v}*"`])
      .join(',');
    params.push(`or=(${encodeURIComponent(ors)})`);
  }
  return params.join('&');
}

// ========== ВАКАНСІЇ: URL, МЕТА, JobPosting ==========
export function jobPath(job) {
  return `/job/${job.id}`;
}

export function cleanCity(city) {
  return String(city || '')
    .replace(/[\s.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Коли роботодавець востаннє казав, що вакансія актуальна: дав оголошення або підтвердив його
export const jobCheckedAt = (job) => new Date(job?.confirmed_at || job?.created_at || 0).getTime() || 0;

export function isJobFresh(job, now = Date.now()) {
  const checked = jobCheckedAt(job);
  if (!checked) return false;
  return now - checked < JOB_FRESH_DAYS * 24 * 60 * 60 * 1000;
}

// "160-170 Kč/год" → { min:160, max:170, unit:'HOUR' }
export function parseSalary(salary) {
  if (!salary) return null;
  const str = String(salary).toLowerCase();
  const unit = /год|hod|hour|\/h\b/.test(str)
    ? 'HOUR'
    : /міс|mes|měs|month/.test(str)
      ? 'MONTH'
      : null;
  const nums = (str.replace(/(\d)[\s .](?=\d{3}\b)/g, '$1').match(/\d+/g) || [])
    .map((n) => parseInt(n, 10))
    .filter((n) => n > 0);
  if (!nums.length) return null;
  let [min, max] = nums;
  if (max === undefined) max = min;
  // "45-50000" → 45000-50000
  if (max >= 1000 && min < 100) min *= 1000;
  if (min > max) [min, max] = [max, min];
  const guessedUnit = unit || (max >= 5000 ? 'MONTH' : 'HOUR');
  // відсікаємо явно хибні значення
  if (guessedUnit === 'HOUR' && (min < 50 || max > 2000)) return null;
  if (guessedUnit === 'MONTH' && (min < 5000 || max > 500000)) return null;
  return { min, max, unit: guessedUnit };
}

const EXPERIENCE_LABELS = { no: 'без досвіду', junior: 'досвід 1–3 роки', senior: 'досвід 3+ роки' };
const HOUSING_LABELS = { provide: 'житло надається', help: 'допомога з житлом', not: 'без житла' };
const LANGUAGE_LABELS = { bez: 'без чеської', bazova: 'базова чеська', vilna: 'вільна чеська' };

export function jobMeta(job) {
  const city = cleanCity(job.city);
  const title = `${job.title}${city ? ` — робота в ${city}` : ''} | ${SITE_NAME}`;
  const bits = [
    `Вакансія «${job.title}»${city ? ` у місті ${city}` : ''}.`,
    job.salary ? `Зарплата: ${job.salary}.` : '',
    job.company ? `Роботодавець: ${job.company}.` : '',
  ].filter(Boolean);
  const conditions = [
    HOUSING_LABELS[job.housing],
    LANGUAGE_LABELS[job.language],
    EXPERIENCE_LABELS[job.experience],
  ].filter(Boolean);
  if (conditions.length) bits.push(`Умови: ${conditions.join(', ')}.`);
  let description = bits.join(' ');
  if (description.length < 120 && job.description) {
    description += ` ${String(job.description).replace(/\s+/g, ' ').slice(0, 160)}`;
  }
  description = description.replace(/\s+/g, ' ').trim();
  if (description.length > 200) description = `${description.slice(0, 197).trim()}…`;
  return { title, description, h1: `${job.title}${city ? ` в ${city}` : ''}` };
}

const escapeHtml = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function buildJobPosting(job) {
  if (!job || !isJobFresh(job)) return null;
  const created = new Date(job.created_at);
  const validThrough = new Date(jobCheckedAt(job) + JOB_FRESH_DAYS * 24 * 60 * 60 * 1000);
  const city = cleanCity(job.city);
  const salary = parseSalary(job.salary);

  const employmentType = [];
  if (job.schedule === 'Часткова зайнятість') employmentType.push('PART_TIME');
  else if (job.schedule === 'Повна зайнятість' || job.contract_type === 'hpp')
    employmentType.push('FULL_TIME');
  if (job.contract_type === 'dpp' || job.contract_type === 'dpc') employmentType.push('TEMPORARY');
  if (!employmentType.length) employmentType.push('FULL_TIME');

  const descriptionHtml = `<p>${escapeHtml(withoutSource(job.description) || job.title).replace(/\n+/g, '<br>')}</p>`;

  const schema = {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: descriptionHtml,
    datePosted: created.toISOString(),
    validThrough: validThrough.toISOString(),
    employmentType: employmentType.length === 1 ? employmentType[0] : employmentType,
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company || 'Роботодавець через Robota-CZ',
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: city || 'Česká republika',
        addressCountry: 'CZ',
      },
    },
    identifier: {
      '@type': 'PropertyValue',
      name: SITE_NAME,
      value: job.id,
    },
    directApply: !jobSource(job),
    url: `${SITE_URL}${jobPath(job)}`,
  };

  if (salary) {
    schema.baseSalary = {
      '@type': 'MonetaryAmount',
      currency: 'CZK',
      value:
        salary.min === salary.max
          ? { '@type': 'QuantitativeValue', value: salary.min, unitText: salary.unit }
          : {
              '@type': 'QuantitativeValue',
              minValue: salary.min,
              maxValue: salary.max,
              unitText: salary.unit,
            },
    };
  }
  if (job.industry) schema.industry = job.industry;
  if (job.experience === 'no') {
    schema.experienceRequirements = 'no requirements';
  }
  return schema;
}

// ========== СТАТИЧНІ СТОРІНКИ ==========
export const currentYear = () => new Date().getFullYear();

export const STATIC_PAGES = {
  '/': {
    // Рік рахується сам: 1 січня в заголовку з'явиться новий
    get title() {
      return `Робота в Чехії для українців ${currentYear()} — вакансії з житлом | Robota-CZ`;
    },
    description:
      'Робота в Чехії для українців: вакансії в Празі, Брно, Пльзені та по всій країні. З житлом, без чеської, без посередників, для жінок, чоловіків і пар. Безкоштовно.',
    changefreq: 'daily',
    priority: 1.0,
  },
  '/dodaty-vakansiyu': {
    title: 'Дати вакансію в Чехії безкоштовно: знайти працівників | Robota-CZ',
    description:
      'Дайте вакансію в Чехії безкоштовно. Вставте своє оголошення, ШІ сам заповнить форму, і вакансію побачать українці, які шукають роботу.',
    changefreq: 'monthly',
    priority: 0.7,
  },
  '/insights': {
    title: 'Ринок праці в Чехії: зарплати та вакансії по містах | Robota-CZ',
    description:
      'Аналітика ринку праці в Чехії для українців: середні зарплати, кількість вакансій по містах і галузях, популярні умови роботи.',
    changefreq: 'weekly',
    priority: 0.6,
  },
  '/faq': {
    title: 'Часті питання про роботу в Чехії | Robota-CZ',
    description:
      'Відповіді на часті питання про пошук роботи в Чехії для українців: документи, контракти HPP, DPP, DPČ, житло та розміщення вакансій на Robota-CZ.',
    changefreq: 'monthly',
    priority: 0.5,
  },
  '/support': {
    title: 'Підтримка та контакти | Robota-CZ',
    description: 'Звʼяжіться з командою Robota-CZ: питання щодо вакансій, акаунта, співпраці та реклами.',
    changefreq: 'monthly',
    priority: 0.3,
  },
  '/terms': {
    title: 'Умови використання | Robota-CZ',
    description: 'Умови використання сервісу пошуку роботи Robota-CZ.',
    changefreq: 'yearly',
    priority: 0.2,
  },
  '/privacy': {
    title: 'Політика конфіденційності | Robota-CZ',
    description: 'Як Robota-CZ обробляє та захищає персональні дані користувачів.',
    changefreq: 'yearly',
    priority: 0.2,
  },
  '/cookies': {
    title: 'Політика cookies | Robota-CZ',
    description: 'Які файли cookies використовує Robota-CZ і навіщо.',
    changefreq: 'yearly',
    priority: 0.2,
  },
  '/rules': {
    title: 'Правила розміщення вакансій | Robota-CZ',
    description: 'Правила розміщення вакансій, резюме та підробітків на Robota-CZ.',
    changefreq: 'yearly',
    priority: 0.2,
  },
};

// Сторінки, які не повинні індексуватися
export const NOINDEX_PREFIXES = [
  '/saved',
  '/profile',
  '/applications',
  '/my-jobs',
  '/gotova',
  '/admin',
  '/reset-password',
  '/auth',
  '/resume',
  '/tg',
  '/tg-outjob',
  '/vinegret',
  '/prace',
  '/gromada',
];

export function isNoindexPath(pathname) {
  return NOINDEX_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// Комбінації з 2+ параметрів індексуємо лише якщо є достатньо вакансій,
// прості сторінки (одна професія / фільтр / місто) — якщо є хоч одна.
export function shouldIndexListing(sel, count) {
  const dims = [sel.profession, sel.city, sel.filter].filter(Boolean).length;
  return dims <= 1 ? count > 0 : count >= MIN_JOBS_FOR_INDEX;
}
