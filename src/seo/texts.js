// Корисний текст під вакансіями на головній, сторінках міст і категорій.
// Усі цифри рахуються з вакансій на сайті. Той самий текст отримують і люди (React),
// і Google (middleware.js), тому тут немає ні React, ні HTML.
import { FAQ_GROUPS } from '../data/faq.js';
import { adviceText, contracts } from '../utils/jobAdvice.js';
import { MONTH_HOURS, ratesOf, usualRate } from '../utils/jobStats.js';
import { formatKc } from '../utils/salary.js';
import { plural } from '../utils/plural.js';
import { CITIES, FILTERS, PROFESSIONS, currentYear, jobMatches, listingMeta, listingPath, shouldIndexListing } from './config.js';

export const TEXT_FIELDS =
  'city,normalized_city,industry,salary,housing,advances,medical_insurance,couples,gender_audience,language,experience,contract_type,work_type';

const ENOUGH = 5;
// Число й крони не розриваємо між рядками
const kc = (n) => formatKc(n).replace(/ /g, '\u00a0');
const jobsWord = (n) => `${n} ${plural(n, 'вакансія', 'вакансії', 'вакансій')}`;

const CONDITIONS = {
  ubytovani: 'Дають житло',
  'bez-znalosti-ceskogo': 'Чеська не потрібна',
  'bez-dosvidu': 'Беруть без досвіду',
  'dlya-zhinok': 'Беруть жінок',
  'dlya-cholovikiv': 'Беруть чоловіків',
  'dlya-par': 'Беруть пари',
  'bez-poserednykiv': 'Напряму, без посередників',
  'oficiyne-pracevlashtuvannya': 'Договір HPP',
  medstrahovka: 'Є медстраховка',
  'ye-avansy': 'Дають аванси',
};

const OPPOSITE = { 'dlya-zhinok': 'dlya-cholovikiv', 'dlya-cholovikiv': 'dlya-zhinok' };

const WORK_IN = {
  sklad: 'на складі',
  zavod: 'на заводі',
  budivnytstvo: 'на будівництві',
  prybylnyky: 'у прибиранні',
  kuhnia: 'на кухні',
  vodiy: 'за кермом',
  office: 'в офісі',
};

const joinWords = (words) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} та ${words[words.length - 1]}`;

// Адреса сторінки, де до вибраного додали ще одну умову. Немає такої сторінки або вона порожня: без посилання
function linkFor(sel, extra, count) {
  const next = { ...sel, ...extra };
  if (next.profession && next.filter && !next.city) return null;
  return shouldIndexListing(next, count) ? listingPath(next) : null;
}

const countRows = (jobs, sel, key, labels) =>
  Object.entries(labels)
    .filter(([slug]) => slug !== sel[key])
    .map(([slug, label]) => ({ slug, label, count: jobs.filter((job) => jobMatches(job, { [key]: slug })).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);

const toRows = (rows, sel, key) =>
  rows.map(({ slug, label, count }) => ({
    label,
    value: jobsWord(count),
    to: linkFor(sel, { [key]: slug }, count),
  }));

const names = (dictionary) => Object.fromEntries(Object.entries(dictionary).map(([slug, { name }]) => [slug, name]));

function payBlock(jobs, title) {
  const rates = ratesOf(jobs);
  if (rates.length < ENOUGH) return null;
  const usual = Math.round(usualRate(rates));
  const month = Math.round((usual * MONTH_HOURS) / 100) * 100;
  return {
    title,
    text: `Звичайна ставка ${kc(usual)} за годину, це близько ${kc(month)} на місяць до податків. Половина вакансій платить більше, половина менше. Порахували за ${rates.length} ${plural(rates.length, 'вакансією', 'вакансіями', 'вакансіями')} на сайті.`,
  };
}

// «Найчастіше на заводі, на складі та у прибиранні»
const topWork = (jobs) =>
  joinWords(
    countRows(jobs, {}, 'profession', WORK_IN)
      .slice(0, 3)
      .map(({ label }) => label),
  );

const AGENCY = { question: 'Краще напряму чи через агентство?', answer: adviceText('agency') };

// Відповіді, яких немає в цифрах: лише на сторінках однієї умови, щоб не повторювати їх у кожному місті
const ANSWERS = {
  ubytovani: [
    {
      question: 'Скільки коштує житло від роботодавця?',
      answer:
        'У кожного по-різному: десь безкоштовно, десь суму віднімають із зарплати. Дивіться ціну у вакансії або спитайте до приїзду. Попросіть фото кімнати й дізнайтеся, скільки людей у ній живе.',
    },
    {
      question: 'Що буде з житлом, якщо піти з роботи?',
      answer: 'Зазвичай його треба звільнити. Спитайте наперед, скільки днів вам дадуть на переїзд, і попросіть записати це в договорі.',
    },
  ],
  'dlya-zhinok': [
    {
      question: 'Чи є сидяча робота для жінок?',
      answer:
        'Буває: сортування, пакування дрібних речей, збирання електроніки. В оголошенні про це пишуть не завжди, тому спитайте роботодавця, чи можна сидіти і скільки важать речі, які треба піднімати.',
    },
  ],
  'dlya-par': [
    {
      question: 'Чи житиме пара разом?',
      answer: 'Часто так, але окрему кімнату дають не всі. Спитайте про це до приїзду, а ще дізнайтеся, чи будете ви в одній зміні.',
    },
  ],
  'bez-poserednykiv': [
    AGENCY,
    {
      question: 'Чи треба платити за вакансію?',
      answer:
        'Ні. На Robota-CZ вакансії відкриті безкоштовно. Якщо за роботу, документи чи місце в житлі просять гроші наперед, не платіть і напишіть нам.',
    },
  ],
  'oficiyne-pracevlashtuvannya': [
    { question: 'Що дає договір HPP?', answer: contracts()[0].lines.map((line) => `• ${line}`).join('\n') },
  ],
  'ye-avansy': [
    {
      question: 'Коли дають аванс?',
      answer: 'У кожного роботодавця свої правила. Спитайте, після скількох днів роботи можна взяти перший аванс, скільки дають і чи віднімуть його з найближчої зарплати.',
    },
  ],
};

// «у 99 з 131 вакансії», «у 24 з 70 вакансій»
const share = (n, total) =>
  n === total ? 'в усіх вакансіях на цій сторінці' : `у ${n} з ${total} ${plural(total, 'вакансії', 'вакансій', 'вакансій')}`;

function questionsFor(sel, jobs, where) {
  const list = [];
  const total = jobs.length;
  const add = (question, answer) => list.push({ question, answer });
  const having = (filter) => (filter === sel.filter ? [] : jobs.filter((job) => jobMatches(job, { filter })));
  const who = { 'dlya-zhinok': 'жінок', 'dlya-cholovikiv': 'чоловіків', 'dlya-par': 'пари' }[sel.filter];
  // «Чи є робота на складі без чеської в Празі?», а де вже є «без» чи «з»: «Робота з житлом в Празі: чи потрібна чеська?»
  const about = ['робота', sel.profession && PROFESSIONS[sel.profession].nameIn, who && FILTERS[sel.filter].name]
    .filter(Boolean)
    .join(' ');
  const { h1 } = listingMeta(sel, total);
  const ask = (condition, short) => (sel.filter && !who ? `${h1}: ${short}?` : `Чи є ${about} ${condition} ${where}?`);
  const answer = (text) => (sel.filter && !who ? text.charAt(0).toUpperCase() + text.slice(1) : `Так, ${text}`);

  const work = topWork(jobs);
  if (who && work && total >= ENOUGH) add(`Куди найчастіше беруть ${who} ${where}?`, `Найбільше вакансій ${work}.`);

  const noCzech = sel.filter === 'bazova-ceska' ? [] : having('bez-znalosti-ceskogo');
  if (noCzech.length) {
    const noCzechWork = !sel.profession && noCzech.length >= ENOUGH && topWork(noCzech);
    add(
      ask('без чеської', 'чи потрібна чеська'),
      `${answer('чеська не потрібна')} ${share(noCzech.length, total)}.${noCzechWork ? ` Найчастіше це робота ${noCzechWork}.` : ''}`,
    );
  }
  const housed = having('ubytovani');
  if (housed.length) {
    add(
      ask('з житлом', 'чи дають житло'),
      `${answer('житло надають')} ${share(housed.length, total)}. Перед приїздом спитайте, скільки воно коштує і скільки людей у кімнаті.`,
    );
  }
  const direct = having('bez-poserednykiv');
  if (direct.length) {
    add(
      ask('без посередників', 'чи можна влаштуватися напряму'),
      `${answer('напряму роботодавець наймає')} ${share(direct.length, total)}.${direct.length < total ? ' Решта через агентства з працевлаштування.' : ''}`,
    );
  }
  if (!sel.city && !sel.profession) list.push(...(ANSWERS[sel.filter] || []));
  return list;
}

// sel: що вибрано на сторінці, jobs: усі її вакансії. Для трьох умов одразу тексту немає
export function listingText(sel, jobs) {
  const chosen = [sel.profession, sel.city, sel.filter].filter(Boolean).length;
  if (!jobs?.length || chosen > 2) return null;
  const city = sel.city && CITIES[sel.city];
  const where = city ? `в ${city.nameLoc}` : 'в Чехії';

  const { h1 } = listingMeta(sel, jobs.length);
  const blocks = [
    payBlock(
      jobs,
      sel.profession || sel.filter
        ? `Скільки платять: ${h1.charAt(0).toLowerCase()}${h1.slice(1)}`
        : `Скільки платять ${where}`,
    ),
  ];
  const add = (title, rows) => rows.length > 1 && blocks.push({ title, rows });

  if (!sel.profession) {
    add(
      city ? `Робота ${city.name}: кого шукають` : 'Кого шукають',
      toRows(countRows(jobs, sel, 'profession', names(PROFESSIONS)), sel, 'profession'),
    );
  }
  if (!sel.city) add('У яких містах', toRows(countRows(jobs, sel, 'city', names(CITIES)), sel, 'city'));
  add(
    'Що пропонують роботодавці',
    toRows(
      countRows(jobs, sel, 'filter', CONDITIONS).filter(({ slug }) => !(sel.filter in OPPOSITE) || slug !== OPPOSITE[sel.filter]),
      sel,
      'filter',
      // дві умови одразу не мають своєї сторінки
    ).map((row) => (sel.filter ? { ...row, to: null } : row)),
  );

  return { blocks: blocks.filter(Boolean), questions: questionsFor(sel, jobs, where) };
}

const HOME_QUESTIONS = ['biometria', 'papers', 'agency'];

export function homeText(jobs) {
  const blocks = [];
  if (jobs?.length) {
    blocks.push(
      {
        title: `Робота в Чехії для українців у ${currentYear()} році`,
        text: `На Robota-CZ зараз ${jobsWord(jobs.length)}. Можна шукати за містом, професією, житлом і договором, а відгукнутися безкоштовно.`,
      },
      payBlock(jobs, 'Робота Чехія: скільки платять'),
      { title: 'У яких містах', rows: toRows(countRows(jobs, {}, 'city', names(CITIES)).slice(0, 8), {}, 'city') },
      { title: 'Яку роботу можна знайти', rows: toRows(countRows(jobs, {}, 'profession', names(PROFESSIONS)), {}, 'profession') },
      { title: 'Що пропонують роботодавці', rows: toRows(countRows(jobs, {}, 'filter', CONDITIONS), {}, 'filter') },
    );
  }
  blocks.push({
    title: 'Які бувають договори',
    points: contracts().map(({ name, lines }) => `${name}. ${lines[0]}`),
  });
  const all = FAQ_GROUPS.flatMap(({ items }) => items);
  return {
    blocks: blocks.filter(Boolean),
    questions: HOME_QUESTIONS.map((id) => all.find((item) => item.id === id)).map((item) => ({
      question: item.question,
      answer: item.answer(),
    })),
  };
}

// Найважливіші сторінки: на них веде головна
export const POPULAR = [
  { filter: 'dlya-zhinok', city: 'praha' },
  { filter: 'dlya-zhinok', city: 'brno' },
  { filter: 'dlya-cholovikiv', city: 'praha' },
  { filter: 'ubytovani', city: 'praha' },
  { filter: 'ubytovani', city: 'brno' },
  { filter: 'ubytovani', city: 'plzen' },
  { filter: 'bez-poserednykiv', city: 'praha' },
  { filter: 'bez-znalosti-ceskogo', city: 'praha' },
  { filter: 'dlya-par', city: 'praha' },
].map((sel) => ({ to: listingPath(sel), label: `${FILTERS[sel.filter].title} в ${CITIES[sel.city].nameLoc}` }));
