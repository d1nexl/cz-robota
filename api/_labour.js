import { blank, buildJob, salaryProblem } from '../src/components/post/model.js';
import { CITIES } from '../src/seo/config.js';
import { readContacts } from '../src/utils/jobFromText.js';
import { withSource } from '../src/utils/jobSource.js';
import { MODELS } from './_models.js';
import { parseJob } from './parse-job.js';

// Відкриті дані служби зайнятості Чехії (MPSV): https://data.mpsv.cz/web/data/prirustky-volnych-mist-za-celou-cr
// Щодня з'являється файл із новими, зміненими й закритими вакансіями. Ключ не потрібен.
// Місто, зарплату, договір і контакти беремо просто з файлу, ШІ лише перекладає опис.

const DATA = 'https://data.mpsv.cz/od/soubory';
const DAY = 24 * 60 * 60 * 1000;
// Файл виходить не щодня (вихідні, свята), тому дивимось на тиждень назад
const DAYS_BACK = 7;

const load = async (path) => {
  const response = await fetch(`${DATA}/${path}`, { signal: AbortSignal.timeout(30000) });
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return (await response.json()).polozky || [];
};

const code = (item) => String(item?.id || '').split('/')[1] || '';

// Останній відомий запис про кожну вакансію: { номер: запис }
export async function loadChanges(now = Date.now()) {
  const days = Array.from({ length: DAYS_BACK + 1 }, (_, i) => new Date(now - i * DAY).toISOString().slice(0, 10));
  const files = await Promise.allSettled(
    days.map((day) => load(`volna-mista-prirustek/volna-mista-prirustek-${day}.json`)),
  );
  const failed = files.filter((file) => file.status === 'rejected');
  if (failed.length === files.length) throw failed[0].reason;
  failed.forEach((file) => console.error('Labour office file failed:', file.reason.message));

  const latest = new Map();
  for (const item of files.flatMap((file) => file.value || [])) {
    const id = String(item.portalId);
    const known = latest.get(id);
    if (!known || String(item.datumZmeny) > String(known.datumZmeny)) latest.set(id, item);
  }
  return latest;
}

const expired = (item, at) => Boolean(item.expirace) && !(new Date(item.expirace).getTime() > at);

export const isClosed = (item, now = Date.now()) =>
  code(item.typZmenyOpenData) === 'zruseny' || expired(item, now);

// Контактну особу не публікуємо, лише телефон і пошту
function contactsOf(item) {
  const first = item.prvniKontaktSeZamestnavatelem || {};
  const places = [first.komuSeHlasit, first.kdeSeHlasit, ...(item.mistoVykonuPrace?.pracoviste || [])];
  for (const place of places) {
    const found = readContacts([place?.telefon, place?.email].filter(Boolean).join('\n'));
    if (found.length) return found;
  }
  return [];
}

const textOf = (item) => {
  const person = item.prvniKontaktSeZamestnavatelem?.komuSeHlasit || {};
  let text = String(item.upresnujiciInformace?.cs || '').split(/Způsob prvního kontaktu/i)[0];
  for (const name of [person.jmeno, person.prijmeni]) if (name?.length > 2) text = text.replaceAll(name, '');
  return text
    .replace(/^.*(?:\bKO\b|kontaktní osoba|kontakt(?:ujte)?)\s*:.*$/gim, '')
    .replace(/(?<!\p{L})(?:paní|pan|pí|p)\.?\s+\p{Lu}\p{L}+(?:\s+\p{Lu}\p{L}+)?/gu, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const benefits = (item) => item.vyhodyVolnehoMista || [];
const hasHousing = (item) =>
  benefits(item).some(({ vyhoda }) => code(vyhoda) === 'ubyt') ||
  (/ubytov/i.test(textOf(item)) && !/(bez|ne\p{L}*|není)\s+(?:\p{L}+\s+)?ubytov|ubytov\p{L}*\s+ne/iu.test(textOf(item)));

const isHourly = (item) => code(item.typMzdy) === 'hod';

// Підходить людині з України: беруть іноземців, робітнича професія, нормальна оплата, є куди подзвонити
export function isSuitable(item, now = Date.now()) {
  return (
    !isClosed(item, now + 14 * DAY) &&
    item.cizinecMimoEu === true &&
    code(item.zverejnovat) === 'ano' &&
    item.pocetMist > 0 &&
    now - new Date(item.datumVlozeni).getTime() < 14 * DAY &&
    /^[5789]/.test(code(item.profeseCzIsco)) &&
    item.mesicniMzdaOd >= (isHourly(item) ? 130 : 25000) &&
    textOf(item).length > 120 &&
    contactsOf(item).length > 0
  );
}

const BIG_CITIES = new Set(Object.values(CITIES).map((city) => city.nameCs));

function score(item, city) {
  const text = textOf(item);
  const monthly = item.mesicniMzdaOd * (isHourly(item) ? 168 : 1);
  return (
    (hasHousing(item) ? 6 : 0) +
    (/ukrajin|cizin/i.test(text) ? 2 : 0) +
    (/zaučen|zaškol|bez praxe|praxe není/i.test(text) ? 1 : 0) +
    (contactsOf(item).some(({ type }) => type === 'phone') ? 2 : 0) +
    (BIG_CITIES.has(city) ? 2 : 0) +
    Math.min(monthly / 15000, 3)
  );
}

// У записах є лише коди міст
export async function cityNames() {
  const [towns, districts] = await Promise.all([load('ciselniky/obce.json'), load('ciselniky/okresy.json')]);
  const names = new Map([...towns, ...districts].map((place) => [place.id, place.nazev?.cs]));
  return (item) => {
    const place = item.mistoVykonuPrace || {};
    const id =
      place.obec?.id || place.pracoviste?.find((spot) => spot.adresa?.obec?.id)?.adresa.obec.id || place.okresy?.[0]?.id;
    return names.get(id) || '';
  };
}

// Найкращі спершу. Одна фірма й одна галузь професій не повторюються поспіль
export function rank(items, cityOf, usedCompanies) {
  const seen = new Set(usedCompanies);
  return items
    .map((item) => ({ item, city: cityOf(item), company: item.zamestnavatel?.nazev?.trim() || '' }))
    .filter(({ city, company }) => city && company)
    .map((entry) => ({ ...entry, score: score(entry.item, entry.city) }))
    .sort((a, b) => b.score - a.score)
    .filter(({ company }) => !seen.has(company) && seen.add(company));
}

const CZECH = { akt: 'vilna', pas: 'bazova' };

function scheduleOf(item, contracts) {
  if (contracts.includes('zkraceny') && !contracts.includes('plny')) return 'part';
  return ['jednoSm', 'pruznaPd', 'neurceno', ''].includes(code(item.smennost)) ? 'full' : 'shift';
}

// Запис служби зайнятості → рядок таблиці jobs (без user_id)
export async function toJob({ item, city, company }) {
  const contracts = (item.pracovnePravniVztahy || []).map(code);
  const contract = contracts.some((kind) => ['plny', 'zkraceny'].includes(kind))
    ? 'hpp'
    : ['dpc', 'dpp'].find((kind) => contracts.includes(kind)) || '';
  const from = Math.round(item.mesicniMzdaOd);
  const to = Math.round(item.mesicniMzdaDo || 0);
  const unit = isHourly(item) ? 'Kč za hodinu' : 'Kč měsíčně';
  const text = [
    `Pozice: ${item.pozadovanaProfese?.cs}`,
    `Mzda: ${from}${to > from ? ` až ${to}` : ''} ${unit}`,
    textOf(item),
    ...benefits(item).map(({ vyhoda, popis }) => (code(vyhoda) === 'ubyt' ? 'Výhoda: ubytování' : popis && `Výhoda: ${popis}`)),
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 6000);

  let answer = null;
  for (const option of MODELS) {
    if (!option.host.key()) continue;
    try {
      // Поспішати нікуди, тому даємо моделі більше подумати
      const careful = option.extra?.reasoning_effort ? { ...option, extra: { reasoning_effort: 'medium' } } : option;
      answer = await parseJob(careful, text, 45000);
      break;
    } catch (error) {
      console.error('Labour office translation failed:', error.message);
    }
  }
  if (!answer?.title || !answer.description || !answer.industry) return null;

  const czech = (item.pozadovanaJazykovaZnalost || []).find(({ jazyk }) => code(jazyk) === 'ceJ');
  // Умови житла в записах майже ніколи не вказані, а ШІ любить дописати «безкоштовне»
  const free = /ubytov[^.\n]*(zdarma|bezplat)|(zdarma|bezplat)[^.\n]*ubytov/i.test(text);
  const housing = hasHousing(item) ? 'provide' : answer.housing === 'provide' ? '' : answer.housing;
  const form = {
    ...blank('job'),
    ...answer,
    company,
    city,
    // Агентство це чи сам роботодавець, у записі не сказано
    workType: /agentur|personál|personal|human resources|recruit/i.test(company) ? 'agency' : '',
    salaryFrom: String(from),
    salaryTo: to > from ? String(to) : '',
    salaryPeriod: isHourly(item) ? 'hour' : 'month',
    schedule: scheduleOf(item, contracts),
    contractType: contract,
    medicalInsurance: contract === 'hpp' ? true : null,
    language: CZECH[code(czech?.urovenZnalosti)] || answer.language,
    housing,
    housingPaymentType: housing !== 'provide' ? '' : answer.housingPrice ? 'paid' : free ? 'free' : '',
    description: free ? answer.description : answer.description.replace(/безкоштовн\p{L}*\s+(?=житл|прожив)/giu, ''),
    contacts: contactsOf(item),
  };
  if (salaryProblem(form)) return null;
  const job = buildJob(form);
  return { ...job, description: withSource(job.description, item.portalId) };
}
