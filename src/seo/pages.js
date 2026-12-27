// Текст питань, аналітики, підтримки й правил для початкового HTML.
// Береться з тих самих файлів, що й сторінки на сайті, тож Google і люди читають одне й те саме.
import { ADD_JOB, ADD_JOB_PATH } from '../data/addJob.js';
import { FAQ_GROUPS } from '../data/faq.js';
import { LEGAL } from '../data/legal.js';
import { contracts } from '../utils/jobAdvice.js';
import { MONTH_HOURS, compareRates, ratesOf, usualRate } from '../utils/jobStats.js';
import { formatKc } from '../utils/salary.js';
import { plural } from '../utils/plural.js';
import { CITIES, PROFESSIONS } from './config.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;

// Ті самі правила, що в RichText: абзаци, рядки з «•» або «1.» стають списком
function richText(text) {
  const html = [];
  let points = [];
  const flush = () => {
    if (points.length) html.push(list(points));
    points = [];
  };
  text.split('\n').forEach((line) => {
    if (!line.trim()) return;
    const point = line.match(/^(?:•|\d+\.)\s*(.+)/);
    if (point) {
      points.push(esc(point[1]));
      return;
    }
    flush();
    html.push(`<p>${esc(line)}</p>`);
  });
  flush();
  return html.join('');
}

const faqHtml = () => {
  const cards = contracts()
    .map(({ name, full, lines }) => `<h3>${esc(name)}</h3><p>${esc(full)}</p>${list(lines.map(esc))}`)
    .join('');
  const groups = FAQ_GROUPS.map(
    ({ title, items }) =>
      `<h2>${esc(title)}</h2>${items.map((item) => `<h3>${esc(item.question)}</h3>${richText(item.answer())}`).join('')}`,
  ).join('');
  return `<h1>Питання про роботу</h1><p>Договори, зарплата, права й житло в Чехії простими словами.</p><h2>Три договори, які вам запропонують</h2><p>Для постійної роботи просіть HPP: там найбільше захисту.</p>${cards}${groups}`;
};

const legalHtml = ({ title, subtitle, summary, sections, updated }) =>
  `<h1>${esc(title)}</h1><p>${esc(subtitle)}</p><h2>Найважливіше</h2>${list(summary.map(esc))}${sections
    .map((section) => `<h2>${esc(section.title)}</h2>${list(section.items.map(esc))}`)
    .join('')}<p>Оновлено ${esc(updated)}.</p>`;

const supportHtml = () =>
  '<h1>Як ми можемо вам допомогти?</h1><p>Напишіть нам про будь-яку проблему із сайтом, оголошенням чи акаунтом. Відповідає жива людина.</p><p><a href="/faq">Питання про роботу в Чехії</a></p>';

// Блоки й питання із seo/texts.js, ті самі, що показує PageText
export function pageTextHtml(text) {
  if (!text) return '';
  const row = ({ label, value, to }) => `${to ? `<a href="${to}">${esc(label)}</a>` : esc(label)}: ${esc(value)}`;
  const blocks = text.blocks
    .map(
      ({ title, text: lead, rows, points }) =>
        `<h2>${esc(title)}</h2>${lead ? `<p>${esc(lead)}</p>` : ''}${points ? list(points.map(esc)) : ''}${rows?.length ? list(rows.map(row)) : ''}`,
    )
    .join('');
  const questions = text.questions.length
    ? `<h2>Часто питають</h2>${text.questions.map(({ question, answer }) => `<h3>${esc(question)}</h3>${richText(answer)}`).join('')}<p>Більше про договори, податки й документи: <a href="/faq">питання про роботу</a></p>`
    : '';
  return blocks + questions;
}

export const INSIGHTS_FIELDS = 'city,normalized_city,industry,salary,housing,advances,medical_insurance,couples';

const jobsWord = (n) => `${n} ${plural(n, 'вакансія', 'вакансії', 'вакансій')}`;

const rateRows = (rows, path, known) =>
  list(
    rows.map(({ id, label, rate, count }) => {
      const name = known[id] ? `<a href="${path}${id}">${esc(label)}</a>` : esc(label);
      return `${name}: ${formatKc(rate)} за годину, ${jobsWord(count)}`;
    }),
  );

// jobs може бути порожнім, якщо база не відповіла: тоді лишаємо тільки загальний текст
export function insightsHtml(jobs = []) {
  const parts = ['<h1>Скільки платять у Чехії</h1>'];
  const rates = ratesOf(jobs);
  if (rates.length < 5) {
    parts.push('<p>Ставки, житло й договори у вакансіях на сайті.</p>');
    return parts.join('');
  }
  const usual = Math.round(usualRate(rates));
  const month = Math.round((usual * MONTH_HOURS) / 100) * 100;
  const count = (test) => jobsWord(jobs.filter(test).length);
  parts.push(
    `<p>Порахували за ${jobs.length} ${plural(jobs.length, 'оголошенням', 'оголошеннями', 'оголошеннями')} на сайті.</p>`,
    `<h2>Звичайна ставка</h2><p>${formatKc(usual)} за годину, це близько ${formatKc(month)} на місяць до податків. Половина вакансій платить більше, половина менше.</p>`,
    `<h2>Де платять більше</h2><h3>Міста</h3>${rateRows(compareRates(jobs, 'cities'), '/city/', CITIES)}<h3>Робота</h3>${rateRows(compareRates(jobs, 'industries'), '/jobs/', PROFESSIONS)}`,
    `<h2>Що пропонують роботодавці</h2>${list([
      `<a href="/jobs/ubytovani">Дають житло</a>: ${count((job) => job.housing === 'provide')}`,
      `<a href="/jobs/ye-avansy">Дають аванси</a>: ${count((job) => job.advances === true)}`,
      `<a href="/jobs/medstrahovka">Є медстраховка</a>: ${count((job) => job.medical_insurance === true)}`,
      `<a href="/jobs/dlya-par">Беруть пари</a>: ${count((job) => job.couples === true)}`,
    ])}`,
    `<p>Рахуємо лише за оголошеннями на Robota-CZ. Ставки до податків. Місячну зарплату переводимо в погодинну: ділимо на ${MONTH_HOURS} годин.</p>`,
  );
  return parts.join('');
}

const addJobHtml = () => {
  const part = ({ title, text }) => `<h2>${esc(title)}</h2><p>${esc(text)}</p>`;
  return `<h1>${esc(ADD_JOB.title)}</h1><p>${esc(ADD_JOB.subtitle)}</p>${[...ADD_JOB.steps, ...ADD_JOB.questions].map(part).join('')}`;
};

export function staticPageHtml(pathname) {
  if (pathname === ADD_JOB_PATH) return addJobHtml();
  if (pathname === '/faq') return faqHtml();
  if (pathname === '/support') return supportHtml();
  const legal = LEGAL[pathname.slice(1)];
  return legal ? legalHtml(legal) : '';
}
