import { parseSalary } from './filters.js';

const SITE = 'https://robota-cz.cz';
const SOURCE = /\n*Джерело: служба зайнятості Чехії, https:\/\/up\.gov\.cz\S+\s*$/;

export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const group = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

function salaryLine(salary) {
  const pay = parseSalary(salary);
  if (!pay) return salary ? `<b>${escapeHtml(salary)}</b>` : '';
  const sum = `${group(pay.from)}${pay.to ? `–${group(pay.to)}` : ''} Kč`;
  return `<b>${sum}</b> ${pay.hourly ? 'за годину' : 'за місяць'}`;
}

function housingLine(job) {
  if (job.housing === 'help') return 'Допоможуть знайти житло';
  if (job.housing === 'not') return 'Без житла';
  if (job.housing !== 'provide') return '';
  if (job.housing_payment_type === 'free') return 'Житло безкоштовно';
  const price = Number(job.housing_price);
  return price > 0
    ? `Житло за ${group(price)} Kč ${job.housing_price_period === 'day' ? 'за добу' : 'на місяць'}`
    : 'Житло надається';
}

function posted(value) {
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000);
  if (!(days >= 0)) return '';
  if (days === 0) return 'Нова, сьогодні';
  if (days === 1) return 'Вчора';
  return new Date(value).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
}

// Обрізаємо по рядку, щоб не рвати речення
function shorten(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = cut.lastIndexOf('\n');
  return `${(end > max / 2 ? cut.slice(0, end) : cut).trim()}\n…`;
}

export function jobText(job, heading = '') {
  const plus = [
    job.medical_insurance === true && 'медстраховка',
    job.advances === true && 'аванси',
    job.couples === true && 'беруть пари',
  ].filter(Boolean);
  const housing = housingLine(job);
  const salary = salaryLine(job.salary);
  const about = String(job.description || '').replace(SOURCE, '').trim();
  const isOffice = SOURCE.test(job.description || '');

  return [
    heading ? `${heading}\n` : null,
    `<b>${escapeHtml(job.title || 'Вакансія')}</b>`,
    job.company && escapeHtml(job.company),
    '',
    salary && `💰 ${salary}`,
    `📍 ${escapeHtml(String(job.city || 'Чехія').replace(/[\s.]+$/, ''))}`,
    housing && `🏠 ${housing}`,
    job.schedule && `🕒 ${escapeHtml(job.schedule)}`,
    plus.length > 0 && `✅ ${plus.join(', ').replace(/^./, (letter) => letter.toUpperCase())}`,
    about && `\n<blockquote expandable>${escapeHtml(shorten(about, 900))}</blockquote>`,
    `\n<i>${posted(job.created_at)}${isOffice ? '. Джерело: служба зайнятості Чехії' : ''}</i>`,
  ]
    .filter((line) => line || line === '')
    .join('\n');
}

export const jobButton = (job) => ({
  text: 'Відкрити й подзвонити',
  url: `${SITE}/job/${job.id}`,
  style: 'success',
});
