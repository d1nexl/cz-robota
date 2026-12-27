// Вакансії, які щоранку приходять із відкритих даних служби зайнятості Чехії (api/_labour.js).
// Впізнаємо їх за останнім рядком опису з посиланням на оригінал.
const PAGE = 'https://up.gov.cz/volna-mista-v-cr#/volna-mista-detail/';
const LINE = /\n*Джерело: служба зайнятості Чехії, (https:\/\/up\.gov\.cz\/volna-mista-v-cr#\/volna-mista-detail\/(\d+))\s*$/;

export const withSource = (description, id) =>
  `${description}\n\nДжерело: служба зайнятості Чехії, ${PAGE}${id}`;

// { id, url } або null для вакансій, які додав сам роботодавець
export function jobSource(job) {
  const match = String(job?.description || '').match(LINE);
  return match ? { url: match[1], id: match[2] } : null;
}

export const withoutSource = (description) => String(description || '').replace(LINE, '');
