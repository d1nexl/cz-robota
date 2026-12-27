// Перетворює відповідь ШІ на поля форми вакансії (components/post/model.js).
// ШІ може помилитись або вигадати, тому кожен номер, адресу й суму звіряємо з текстом оголошення.
// Чого в тексті немає, лишаємо порожнім: людина допише у формі.

const digits = (value) => String(value ?? '').replace(/\D/g, '');
const line = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const oneOf = (value, allowed) => (allowed.includes(value) ? value : '');
const yesNo = (value) => (typeof value === 'boolean' ? value : null);

// «35 000», «35.000» і «35000» це одне число
const numbersIn = (text) =>
  new Set(
    (text.replace(/(\d)[\s.,\u00a0\u202f](?=\d{3}(?!\d))/g, '$1').match(/\d+/g) || []).map((n) => String(Number(n))),
  );

function amount(value, known) {
  const number = Math.round(Number(String(value ?? '').replace(/[^\d.]/g, '')));
  return number > 0 && known.has(String(number)) ? String(number) : '';
}

// Номер із +420 / 00420, номер без плюса, український 067… і чеський із 9 цифр
const GAP = '[ \\t\\u00a0.()-]{0,2}';
const PHONE = new RegExp(
  [
    `(?:\\+|(?<!\\d)00)[1-9](?:${GAP}\\d){8,13}`,
    `(?<!\\d)(?:420|380)(?:${GAP}\\d){9}`,
    `(?<!\\d)0\\d{2}(?:${GAP}\\d){7}`,
    `(?<!\\d)[2-9]\\d{2}(?:${GAP}\\d){6}`,
  ]
    .map((form) => `${form}(?!\\d)`)
    .join('|'),
  'g',
);
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const TELEGRAM = /(?:t\.me\/|(?<![\w.])@)([a-z]\w{3,31})/gi;
const HIDDEN = '[контакт]';

const MESSENGERS = [
  ['whatsapp', /what'?s\s?app|wa\.me|[ву][ао]т?[сц]+\s?ап/i],
  ['viber', /viber|вайбер|вібер(?![іеу])/i],
];
const ON_TELEGRAM = /telegram|телеграм/i;

// Чеський номер без коду країни не відкривається у WhatsApp
const withCode = (number) => {
  const clean = digits(number).replace(/^00/, '');
  if (clean.length === 9) return `+420${clean}`;
  return clean.length === 10 && clean.startsWith('0') ? `+38${clean}` : `+${clean}`;
};

// Такий текст бачить ШІ
export const hideContacts = (text) =>
  text.replace(EMAIL, HIDDEN).replace(TELEGRAM, HIDDEN).replace(PHONE, HIDDEN);

export function readContacts(text) {
  const found = [];
  const add = (type, value) => {
    if (!found.some((contact) => contact.type === type && contact.value === value)) found.push({ type, value });
  };
  const phones = new Set((text.match(PHONE) || []).map(withCode));
  const names = [...text.replace(EMAIL, ' ').matchAll(TELEGRAM)].map(([, name]) => `@${name}`);

  // Один номер: месенджер могли згадати будь-де. Кілька: дивимось лише той самий рядок
  for (const part of phones.size === 1 ? [text] : text.split('\n')) {
    for (const phone of part.match(PHONE) || []) {
      const number = withCode(phone);
      add('phone', number);
      for (const [type, mention] of MESSENGERS) if (mention.test(part)) add(type, number);
      if (!names.length && ON_TELEGRAM.test(part)) add('telegram', number);
    }
  }
  names.forEach((name) => add('telegram', name));
  (text.match(EMAIL) || []).forEach((email) => add('email', email.toLowerCase()));
  return found.slice(0, 6);
}

// Рядок опису з числом, якого немає в оголошенні, прибираємо
function readDescription(value, known) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\*\*/g, '')
    .replace(/^[ \t]*[-*–—·][ \t]+/gm, '• ')
    .split('\n')
    .filter((row) => !row.includes('контакт]') && [...numbersIn(row)].every((n) => known.has(n)))
    .join('\n')
    .replace(EMAIL, '')
    .replace(PHONE, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 4000);
}

// Про що в оголошенні жодного слова, того не ставимо, навіть якщо ШІ впевнений
const MENTIONS = {
  housing: /жит|жил|прожив|гуртож|общеж|хостел|квартир|кімнат|комнат|ubytov|ubytk|bydl|nocleg|zakwater|mieszk/i,
  experience: /досвід|опыт|навч|обуч|zkušen|zkusen|prax|zauč|doświad/i,
  language: /чеськ|чешск|česk|cesk|czesk|мов[аиуою]|язык|jazyk|język/i,
  genderAudience: /чолов|жін|жен|мужч|хлоп|дівч|парн|парен|девуш|девоч|всіх|всех|muž|žen|kobiet|mężcz|(^|[^\p{L}])пар[аиуы]?([^\p{L}]|$)/iu,
  contractType: /hpp|dpč|dpc|dpp|нрр|хпп|дпп|дпч|договор|договір|угод|офіц|офиц|smlouv|poměr|dohod|umow/i,
  medicalInsurance: /страх|pojišt|pojist|ubezp/i,
  advances: /аванс|záloh|zaloh|zalicz/i,
  couples: /(^|[^\p{L}])пар(а|и|у|ы|ам|ами)?([^\p{L}]|$)|сімейн|семейн|подруж|супруж|pár/iu,
};

const FREE = /безкоштов|бесплат|безоплат|zdarma|zadarmo|bezplat|darmow|bezpłat/i;

export function jobFromText(answer, text) {
  const ai = Object.fromEntries(
    Object.entries(answer || {}).filter(([key]) => !MENTIONS[key] || MENTIONS[key].test(text)),
  );
  const known = numbersIn(text);
  const salaryFrom = amount(ai.salaryFrom, known) || amount(ai.salaryTo, known);
  const salaryTo = amount(ai.salaryTo, known);
  const housing = oneOf(ai.housing, ['provide', 'help', 'not']);
  const housingPrice = housing === 'provide' ? amount(ai.housingPrice, known) : '';
  const contacts = readContacts(text);
  // «Безкоштовно» лише тоді, коли так і написано
  const housingPaymentType =
    ai.housingPaymentType === 'free' && !FREE.test(text) ? '' : oneOf(ai.housingPaymentType, ['free', 'paid']);
  const contractType = oneOf(ai.contractType, ['hpp', 'dpc', 'dpp']);

  return {
    title: line(ai.title, 120),
    company: line(ai.company, 80),
    city: line(ai.city, 60),
    industry: oneOf(ai.industry, ['zavod', 'sklad', 'budivn', 'pryb', 'vodiy', 'kuhnia', 'office', 'it', 'med', 'education']),
    workType: oneOf(ai.workType, ['direct', 'agency']),
    salaryFrom,
    salaryTo: salaryTo === salaryFrom ? '' : salaryTo,
    // Період видно з самої суми, навіть якщо ШІ помилився
    salaryPeriod: salaryFrom ? (Number(salaryFrom) >= 3000 ? 'month' : 'hour') : oneOf(ai.salaryPeriod, ['hour', 'month']) || 'hour',
    schedule: oneOf(ai.schedule, ['full', 'part', 'shift']),
    contractType,
    housing,
    housingPaymentType: housing === 'provide' ? (housingPrice ? 'paid' : housingPaymentType) : '',
    housingPrice,
    housingPricePeriod: oneOf(ai.housingPricePeriod, ['month', 'day']) || 'month',
    experience: oneOf(ai.experience, ['no', 'junior', 'senior']),
    language: oneOf(ai.language, ['bez', 'bazova', 'vilna']),
    genderAudience: oneOf(ai.genderAudience, ['all', 'male', 'female']),
    // На HPP медстраховку платить роботодавець
    medicalInsurance: contractType === 'hpp' ? true : yesNo(ai.medicalInsurance),
    // Лише «Так», коли це є в оголошенні. Інакше лишаємо порожнім
    advances: ai.advances === true || null,
    couples: ai.couples === true || null,
    description: readDescription(ai.description, known),
    contacts: contacts.length ? contacts : [{ type: 'phone', value: '' }],
  };
}
