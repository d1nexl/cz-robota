import { EMPTY_FILTERS, FILTERS, filterItems } from './jobFilters';
import { jobCityId } from './cityMatch';
import { formatKc, parseSalary, salaryRank } from './salary';

// Пошук помічника: розуміє звичайний текст («робота в Празі з житлом для пари»)
// українською, російською й чеською і знаходить вакансії прямо в браузері, без ШІ

const LETTERS = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'h', д: 'd', е: 'e', є: 'e', ё: 'e', ж: 'z', з: 'z', и: 'i', і: 'i', ї: 'i',
  й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c',
  ч: 'c', ш: 's', щ: 's', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'u', я: 'a',
};

const plain = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’'ʼ`´]/g, '');

const wordsOf = (text) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Однаковий запис для «Раковник», «Rakovník» і «раковнік»
const sound = (word) =>
  [...plain(word).normalize('NFD').replace(/[\u0300-\u036f]/g, '')]
    .map((letter) => LETTERS[letter] ?? letter)
    .join('')
    .replace(/ch|g/g, 'h')
    .replace(/[yj]/g, 'i')
    .replace(/w/g, 'v')
    .replace(/(.)\1+/g, '$1');

const samePart = (a, b) => {
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  return at;
};

// [умова, значення, слова]. Перевіряється початок кожного слова
const WORDS = [
  ['cities', 'praha', /^(праг|празі|столиц|празк|пражск|prah|prag|praz)/],
  ['cities', 'brno', /^(брно|брні|брна|brn)/],
  ['cities', 'plzen', /^(пльз|плзе|пилз|пілз|plz|pilsen)/],
  ['cities', 'ostrava', /^(острав|ostrav)/],
  ['cities', 'mlada', /^(млад|болеслав|mlad|boleslav)/],
  ['cities', 'liberec', /^(лібер|либер|liber)/],
  ['cities', 'olomouc', /^(оломо|olomo)/],
  ['cities', 'ceske', /^(будей|будєй|budej|buděj)/],
  ['cities', 'hradec', /^(градец|градц|hrad(ec|ci)|кралов|kralov|králov)/],
  ['industries', 'zavod', /^(завод|фабри|вир[оі]бни|производс|оператор|конве|автозавод|zavod|závod|tovar|továr|výrob|vyrob|збірк|збиранн|складанн)/],
  ['industries', 'sklad', /^(склад(?!а[нт]|н)|пакув|пакован|упаков|комплект|логіст|логист|вантажни|грузчи|сортув|sklad|logist)/],
  ['industries', 'budivn', /^(будів|будов|строй|строит|стройк|муляр|маляр|арматур|бетон|покрівел|тесар|сантехн|електрик|stavb|staveb|zedn)/],
  ['industries', 'pryb', /^(прибир|приберан|уборк|уборщ|убират|покоїв|горничн|клін[іи]нг|úklid|uklid|uklíz)/],
  ['industries', 'vodiy', /^(воді(й|я|є|ї)|водит|шофер|курєр|курьер|таксі|такси|řidič|ridic|kurý|kuryr)/],
  ['industries', 'kuhnia', /^(кухн|кухар|повар|ресторан|кафе|офіціант|официант|баріста|бариста|пекар|посудомий|kuch|restaur)/],
  ['industries', 'office', /^(офіс|офис|адміністрат|администрат|бухгалт|kancel)/],
  ['industries', 'it', /^(програміст|программист|розробни|айті|тестувальн|developer|it$|іт$)/],
  ['industries', 'med', /^(медиц|медсест|лікар(?!н)|доглядальн|сиділк|сиделк|санітар|sestr)/],
  ['industries', 'education', /^(вчител|учител|викладач|виховател|воспитател|učitel)/],
  ['housing', 'provide', /^(житл|жить|жити|жил(ь|і|о|л)|прожив|гуртож|общеж|хостел|квартир|ubytov|bydlen)/],
  ['couples', true, /^(пар(а|и|ы|і|у|ою|ой|ам|ами)?$|сімейн|семейн|подруж|вдвох|удвох|вдвоем|семю|сімєю)/],
  ['genderAudience', 'female', /^(жінк|жінок|жіно|женщ|женск|дівч|девуш|девоч|žen)/],
  ['genderAudience', 'male', /^(чолов|мужч|мужск|хлоп|парен|парн|muž)/],
  ['advances', 'yes', /^(аванс|záloh)/],
  ['insurance', 'yes', /^(страхов|страхув|pojišt)/],
  ['remote', true, /^(віддал|дистанц|удален|удалён|онлайн)/],
  ['employment', 'part', /^(неповн|частков|частич|неполн|студент|підробіт|подработ|brigád|brigad)/],
  ['employment', 'shift', /^(змін(и|у|ах|ний|ою|н)|позмін|нічн|ночн|сменн?|směn)/],
  ['contracts', 'hpp', /^(hpp|хпп|гпп)$/],
  ['contracts', 'dpc', /^(dpč|dpc|дпч)$/],
  ['contracts', 'dpp', /^(dpp|дпп)$/],
];

// Умови з кількох слів. Знайдене прибираємо, щоб «без досвіду» не читалось по словах
const PHRASES = [
  ['couples', true, /(^|\s)(з|зі|із|с|со)\s+(моїм\s+|моєю\s+|своїм\s+|своєю\s+)?(чоловіком|дружиною|мужем|женой|хлопцем|дівчиною|коханим|коханою|парнем|девушкой)/g],
  ['couples', null, /(^|\s)пару\s+(дн|день|тиж|міс|мес|годин|час|нед)\S*/g],
  ['housing', null, /(^|\s)(без|не\s+потрібн\S*|не\s+нужн\S*)\s+(житл|жиль)\S*/g],
  ['housing', null, /(^|\s)(житл|жиль)\S*\s+не\s+(потрібн|нужн|треба)\S*/g],
  ['employment', null, /(^|\s)без\s+(нічн|ночн|змін|смен)\S*(\s+(змін|смен)\S*)?/g],
  ['experience', 'no', /(^|\s)(без|нема|немає|нет|не\s+маю)\s+(робочого\s+|досвіду\s+та\s+)?(досвід|опыт|навич|навык)\S*/g],
  ['experience', 'no', /(^|\s)(досвід|опыт)\S*\s+(нема|немає|нет)\S*/g],
  ['languages', 'bez', /(^|\s)без\s+(знання\s+|знания\s+|чеської\s+|чешского\s+)*(чеськ|чешск|мов|язык)\S*(\s+(мов|язык)\S*)?/g],
  ['languages', 'bez', /(^|\s)не\s+(знаю|розмовляю|говорю|володію|владею)\s+(чеськ|чешск|по|мов|язык)\S*(\s+(мов|язык)\S*)?/g],
  ['workType', 'direct', /(^|\s)(без\s+(агенц|агент|посеред|посред)\S*|прям\S*\s+роботодав\S*)/g],
  ['remote', true, /(^|\s)(з|із|из)\s+дому/g],
  ['pay', true, /(^|\s)(висок|найвищ|високооплач|высок|велик|добр|хорош|гарн|найкращ|больш)\S*\s+(зп|зарплат|оплат|плат|зароб)\S*/g],
  ['pay', true, /(^|\s)((добре|багато|гарно|хорошо)\s+плат\S*|високооплач\S*|высокооплач\S*)/g],
];

// Слова, які нічого не додають до пошуку
const NOISE =
  /^(робот|работ|прац(я|ю|і|юв)|вакан|шука|ищу|іщу|знайд|найд|найт|хоч|хотіл|хотел|хоті|потріб|нужн|треба|надо|покаж|показ|дай|давай|підкаж|подскаж|порад|посовет|допомо|помо|будь|ласк|пожалуй|привіт|привет|добр|здрав|вітаю|день|дня|вечір|вечор|ранк|чех|чес|česk|cesk|міст|город|крон|korun|годин|місяц|месяц|зарплат|оплат|плат|ставк|зароб|гроші|надаю|надан|безкоштов|бесплат|досвід|опыт|мов|для|мен|мне|нас|нам|нем|як|які|яка|яке|какая|какие|какой|що|щось|что|десь|где|можн|може|есть|якщо|если|тільк|только|дуже|очень|біля|близьк|рядом|недалек|район|околиц|кращ|нов|свіж|хорош|гарн|норм|легк|прост|теж|також|щоб|чтобы|або|или|але|між|понад|більш|менш|мінімум|від|після|зараз|сейчас|термін|срочн|швидк|було|буде|буду|маю|є|людин|человек|варіант|вариант|оголош|список|пошук|поиск|графік|график|зайнят|інш|друг|еще|ще|всі|усі|все|будь|любу|любая|рок(и|ів|у)?$|тис|год|kč|kc|czk|práce|prace|hled|chci)/;

const EMPTY = { ...EMPTY_FILTERS, towns: [], words: [], pay: false, salary: null };

export const startQuery = (wanted) => ({ ...structuredClone(EMPTY), ...wanted });

function readSalary(text) {
  const found = text.match(
    /(\d{1,3}(?:[\s\u00a0]\d{3})+|\d+)\s*(тис\S*|тыс\S*|к(?=\s|$)|k(?=\s|$))?(?!\s*(?:годин|час(?!у)|рок|рік|лет|км|хв|мин|люд|чол|дн|день|тиж|міс(?:яц|\s)|кг|%))/g,
  );
  for (const piece of found || []) {
    const digits = Number(piece.replace(/\D/g, ''));
    const sum = /[тtкk]/i.test(piece) ? digits * 1000 : digits;
    if (sum >= 100 && sum <= 900) return { from: sum, unit: 'hour' };
    if (sum >= 15000 && sum <= 150000) return { from: sum, unit: 'month' };
  }
  return null;
}

const stemOf = (word) => {
  const key = sound(word);
  return key.slice(0, Math.max(4, key.length - 2));
};

const push = (query, key, value) => {
  if (Array.isArray(query[key])) {
    if (!query[key].some((item) => (item.id ?? item) === (value.id ?? value))) query[key].push(value);
  } else query[key] = value;
};

// «ЧЕРВЕНА-ВОДА (30 км від Праги)» → «Червена-Вода»
const townName = (city) => {
  const name = city.replace(/\(.*?\)/g, '').split(',')[0].trim();
  return name === name.toUpperCase()
    ? name.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (letter) => letter.toUpperCase())
    : name;
};

// Міста, яких немає у фільтрі: беремо прямо з оголошень
function townIndex(jobs) {
  const towns = new Map();
  jobs.forEach((job) => {
    if (jobCityId(job) !== 'other') return;
    wordsOf(job.city).forEach((word) => {
      const key = sound(word);
      if (key.length < 3 || /^(nad|pod|mesto|okres|okol|nova|novi|velk|velik|stara|labem|orlic|cesk|ceh|prah|ostrav|vid|mista|hor|bil)/.test(key)) return;
      if (!towns.has(key)) towns.set(key, townName(job.city));
    });
  });
  return towns;
}

function findTown(word, towns) {
  const key = sound(word);
  const pick = (id) => ({ id, name: towns.get(id) });
  if (towns.has(key)) return pick(key);
  if (key.length < 5 || NOISE.test(word)) return null;
  let best = null;
  towns.forEach((_, town) => {
    const same = samePart(key, town);
    if (town.length >= 5 && same >= Math.max(4, town.length - 1) && key.length - same <= 2) best = pick(town);
  });
  return best;
}

// Текст → умови. known: чи зрозуміли запит, guess: слова знайшлись лише в описах, strange: слова, яких не зрозуміли
export function readQuery(text, jobs) {
  const query = structuredClone(EMPTY);
  let rest = ` ${plain(text).replace(/[^\p{L}\p{N}%]+/gu, ' ')} `;

  query.salary = readSalary(rest);
  PHRASES.forEach(([key, value, pattern]) => {
    rest = rest.replace(pattern, () => {
      if (value !== null) push(query, key, value);
      return ' ';
    });
  });

  const towns = townIndex(jobs);
  const strange = [];
  rest.split(' ').filter(Boolean).forEach((word) => {
    if (/\d/.test(word)) return;
    const hits = WORDS.filter(([, , pattern]) => pattern.test(word));
    if (hits.length) {
      hits.forEach(([key, value]) => push(query, key, value));
      return;
    }
    const town = findTown(word, towns);
    if (town) push(query, 'towns', town);
    else if (word.length > 2 && !NOISE.test(word)) strange.push(word);
  });

  // Рідкісні слова («зварювальник», «LEGO») шукаємо в самих оголошеннях
  const stems = strange.filter((word) => word.length > 3).map((word) => ({ id: stemOf(word), name: word }));
  query.words = stems.filter(({ id }) => jobs.some((job) => sound(job.title).includes(id)));
  const known = describe(query).length > 0 || query.pay;
  // Слова є лише в описах: це здогад, спершу варто спитати ШІ
  if (!known) query.words = stems.filter(({ id }) => jobs.some((job) => sound(job.description).includes(id)));
  return { query, known, guess: !known && query.words.length > 0, strange: strange.filter((word) => !query.words.some(({ name }) => name === word)) };
}

// Умови від ШІ: беремо лише ті значення, які є на сайті
export function readAnswer(raw, jobs) {
  const query = structuredClone(EMPTY);
  FILTERS.vacancy.groups.forEach(({ key, options }) => {
    const ids = options.map(([id]) => id);
    [].concat(raw?.[key] ?? []).filter((id) => ids.includes(id) && id !== 'other').forEach((id) => push(query, key, id));
  });
  ['advances', 'insurance'].forEach((key) => raw?.[key] === true && push(query, key, 'yes'));
  ['couples', 'remote'].forEach((key) => raw?.[key] === true && push(query, key, true));
  query.pay = raw?.pay === true;
  query.salary = readSalary(` ${raw?.salary ?? ''} `);
  const towns = townIndex(jobs);
  wordsOf(raw?.town).forEach((word) => {
    const town = findTown(word, towns);
    if (town) push(query, 'towns', town);
  });
  return query;
}

// «А в Брно?», «з житлом» після пошуку: додаємо до попередніх умов
export function mergeQuery(before, next) {
  const merged = { ...before };
  Object.entries(next).forEach(([key, value]) => {
    if (Array.isArray(value) ? value.length : value) merged[key] = value;
  });
  // Нове місто замінює старе, хоч би в якому списку воно було
  if (next.cities.length || next.towns.length) Object.assign(merged, { cities: next.cities, towns: next.towns });
  return merged;
}

const label = (key, id) => {
  const group = FILTERS.vacancy.groups.find((item) => item.key === key);
  return group?.options.find(([value]) => value === id)?.[1];
};

const LABELS = {
  housing: () => 'з житлом',
  languages: () => 'без чеської',
  experience: (ids) => (ids.includes('no') ? 'без досвіду' : 'з досвідом'),
  couples: () => 'для пари',
  advances: () => 'з авансами',
  insurance: () => 'зі страхуванням',
  remote: () => 'віддалено',
};

// Від найважливішого до того, чим можна поступитися
const ORDER = [
  'cities', 'industries', 'housing', 'couples', 'words', 'salary', 'genderAudience', 'remote', 'employment',
  'contracts', 'workType', 'languages', 'experience', 'advances', 'insurance',
];

export function describe(query) {
  return ORDER.flatMap((key) => {
    const value = query[key];
    if (key === 'cities') {
      const names = [
        ...query.cities.map((id) => label('cities', id)),
        ...query.towns.map(({ name }) => name),
      ];
      return names.length ? [{ key, label: names.join(', ') }] : [];
    }
    if (Array.isArray(value) ? !value.length : !value) return [];
    // Коли галузь відома, рідкісні слова лише піднімають вакансію вище
    if (key === 'words') return query.industries.length ? [] : [{ key, label: `«${value.map(({ name }) => name).join(' ')}»` }];
    if (key === 'salary') return [{ key, label: `від ${formatKc(value.from)}/${value.unit === 'hour' ? 'год' : 'міс'}` }];
    // Посередині речення з малої букви, а «IT» і «HPP» без змін
    const small = (name) => (/^\p{Lu}\p{Ll}/u.test(name) ? name[0].toLowerCase() + name.slice(1) : name);
    const text = LABELS[key]?.(value) ?? value.map((id) => small(label(key, id))).join(', ');
    return [{ key, label: text }];
  });
}

const paysEnough = (job, { from, unit }) => {
  const pay = parseSalary(job.salary);
  if (pay.from === null) return false;
  const best = Math.max(pay.from, pay.to ?? 0);
  const real = pay.unit === 'hour' && pay.from >= 5000 ? 'month' : pay.unit;
  if (real === 'month' && best > 150000) return false;
  if (real === unit) return best >= from;
  return unit === 'hour' ? best / 168 >= from : best * 168 >= from;
};

const wordHits = (job, words) => {
  const title = sound(job.title);
  const text = sound(job.description);
  return words.reduce((sum, { id }) => sum + (title.includes(id) ? 10 : text.includes(id) ? 1 : 0), 0);
};

function matches(jobs, query, keys) {
  const has = (key) => keys.includes(key);
  const filters = { ...EMPTY_FILTERS };
  keys.forEach((key) => {
    if (key in EMPTY_FILTERS && key !== 'cities') filters[key] = query[key];
  });
  const found = filterItems('vacancy', jobs, filters).filter((job) => {
    if (has('cities')) {
      const id = jobCityId(job);
      const inTown = query.towns.length > 0 && wordsOf(job.city).some((word) => query.towns.some(({ id: town }) => town === sound(word)));
      if (!query.cities.includes(id) && !inTown) return false;
    }
    if (has('salary') && !paysEnough(job, query.salary)) return false;
    if (has('words') && !wordHits(job, query.words)) return false;
    return true;
  });
  if (!has('words')) return found;
  // Слово в назві важить більше: опис з «робочим одягом» не означає роботу з одягом
  const titled = found.filter((job) => wordHits(job, query.words) >= 10);
  return titled.length ? titled : found;
}

const TOP_TIME = 3 * 24 * 60 * 60 * 1000;

function sortJobs(jobs, { pay: byPay, words }) {
  const now = Date.now();
  const weight = (job) => {
    if (byPay) return salaryRank(job.salary);
    const promoted = job.isVip ? 2 : job.is_top && now - new Date(job.top_at).getTime() < TOP_TIME ? 1 : 0;
    return promoted * 1e14 + new Date(job.created_at).getTime();
  };
  // Те саме оголошення часто додають кілька разів, показуємо його один раз
  const seen = new Set();
  return jobs
    .map((job) => ({ job, hits: words.length ? wordHits(job, words) : 0, weight: weight(job) }))
    .sort((a, b) => b.hits - a.hits || b.weight - a.weight)
    .map(({ job }) => job)
    .filter((job) => {
      const key = [plain(job.title).trim(), jobCityId(job), job.city, job.salary].join('|');
      return !seen.has(key) && seen.add(key);
    });
}

// Якщо точного збігу немає, поступаємось найменш важливим і чесно кажемо чим
export function findJobs(jobs, query) {
  const keys = describe(query).map(({ key }) => key);
  const options = [];
  for (let mask = 0; mask < 2 ** keys.length; mask += 1) options.push(mask);
  const size = (mask) => mask.toString(2).replace(/0/g, '').length;
  // Старший біт це найменш важлива умова: за однакової кількості її відкидаємо першою
  options.sort((a, b) => size(a) - size(b) || b - a);

  for (const mask of options) {
    const kept = keys.filter((_, at) => !(mask & (1 << at)));
    if (keys.length && !kept.length) break;
    const found = matches(jobs, query, kept);
    if (found.length) {
      return { jobs: sortJobs(found, query), dropped: keys.filter((key) => !kept.includes(key)) };
    }
  }
  return { jobs: [], dropped: keys };
}

// Ті самі умови у вигляді фільтрів головної сторінки. null, якщо фільтри такого не вміють
export function toFilters(query, dropped = []) {
  const keys = describe(query).map(({ key }) => key).filter((key) => !dropped.includes(key));
  if (keys.some((key) => key === 'words' || key === 'salary') || (keys.includes('cities') && query.towns.length)) return null;
  return Object.fromEntries(keys.map((key) => [key, query[key]]));
}
