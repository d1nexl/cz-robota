import { factsForAi } from '../src/utils/jobAdvice.js';

// ШІ для помічника. Перетворює складний запит на умови пошуку або коротко відповідає на питання.
// Самі вакансії шукає сайт (src/utils/jobSearch.js), тому ШІ не може їх вигадати.
//
// Ключ лежить тільки на сервері: змінна GROQ_API_KEY у Vercel.
// Другий, запасний ШІ підключається сам, якщо додати OPENROUTER_API_KEY.

const GROQ = {
  url: 'https://api.groq.com/openai/v1/chat/completions',
  key: () => process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY,
};
const OPENROUTER = {
  url: 'https://openrouter.ai/api/v1/chat/completions',
  key: () => process.env.OPENROUTER_API_KEY,
};

// Безкоштовний ліміт рахується окремо для кожної моделі, тому пробуємо їх по черзі
const MODELS = [
  { host: GROQ, model: 'openai/gpt-oss-120b', extra: { reasoning_effort: 'low' } },
  { host: GROQ, model: 'qwen/qwen3.8-27b' },
  { host: GROQ, model: 'openai/gpt-oss-20b', extra: { reasoning_effort: 'low' } },
  { host: OPENROUTER, model: 'openrouter/free' },
];

const system = () => `Ти помічник сайту robota-cz.cz, де українці шукають роботу в Чехії. Поверни лише JSON.

Якщо людина шукає роботу або розповідає, що вміє, любить чи хоче (навіть без слова «робота»):
{"kind":"search","cities":[],"town":"","industries":[],"housing":[],"couples":false,"genderAudience":[],"experience":[],"languages":[],"employment":[],"advances":false,"insurance":false,"remote":false,"pay":false,"salary":""}
cities: praha, brno, plzen, ostrava, mlada (Млада-Болеслав), liberec, olomouc, ceske (Чеські Будейовиці), hradec. Інше місто пиши чеською в town.
industries: zavod (завод, виробництво), sklad, budivn (будівництво), pryb (прибирання), vodiy, kuhnia, office, it, med, education. Обери 1-3 найближчі до того, що людина вміє чи хоче: шиття, збирання дрібних деталей, спокійна робота руками це zavod; фасування й пакування це sklad.
housing: ["provide"], якщо потрібне житло. genderAudience: male або female, якщо людина пише про це.
experience: ["no"], якщо досвіду немає. languages: ["bez"], якщо людина не знає чеської. employment: full, part, shift.
salary: сума в кронах цифрами, наприклад "200" за годину чи "35000" за місяць. pay: true, якщо головне високий заробіток.
languages, experience, employment і pay став тільки тоді, коли людина прямо про це пише. Нічого не додумуй.

Приклад: «щойно приїхала, грошей мало, треба щось швидко і де ночувати» це {"kind":"search","housing":["provide"]}. Коли сумніваєшся, обирай search.

Якщо людина ставить питання або пише не про пошук роботи:
{"kind":"talk","answer":"відповідь українською, 2-5 простих речень"}
Ти добрий порадник: пояснюй договори, права, зарплату, допомагай вибрати вакансію, підготуватись до дзвінка чи першого дня. Давай конкретні кроки. Пиши без смайликів і зірочок.
Відповідай лише про роботу в Чехії та цей сайт. На інші теми скажи, що допомагаєш тільки з роботою.
Цифри, строки й правила бери тільки з розділу «Факти». Якщо там чогось немає, не вгадуй: так і скажи та порадь suip.gov.cz (інспекція праці) або mpsv.gov.cz. Про документи й візи кажи лише так: це залежить від статусу в Чехії, з тимчасовим захистом окремий дозвіл на роботу не потрібен, решту варто перевірити на ipc.gov.cz (портал МВС Чехії для іноземців).
Сайт: щоб відгукнутись, відкрий вакансію і натисни «Відгукнутись». Щоб дати оголошення, натисни «Дати оголошення» вгорі. Не проси паспортні дані й не обіцяй роботу.

Факти:
${factsForAi()}`;

// ШІ любить вигадувати строки й суми. Речення з числом, якого немає у фактах чи в самому питанні, прибираємо
const numbers = (text) => (text.replace(/(\d)[\s\u00a0\u202f](?=\d{3})/g, '$1').match(/\d+(?:[.,]\d+)?/g) || []);
const SPELLED =
  /(^|\s)(два|дві|двох|три|трьох|чотир\p{L}*|п['’ʼ]ят\p{L}*|шіст\p{L}*|шест\p{L}*|сім|семи|вісім|восьми|дев['’ʼ]ят\p{L}*|десят\p{L}*|двадцят\p{L}*|тридцят\p{L}*|пів)([-‑–]\p{L}+)?\s+(дн|тиж|міс|рок|рік|год|крон|відсот)/iu;

// Інколи ШІ збивається на чеську чи словацьку. Назви в дужках не рахуємо
const inUkrainian = (sentence) => {
  const text = sentence.replace(/\([^)]*\)/g, '');
  const latin = text.match(/\p{Script=Latin}/gu)?.length || 0;
  return latin <= 0.5 * (text.match(/\p{Script=Cyrillic}/gu)?.length || 0);
};

function withoutInvented(answer, text) {
  const known = new Set([...numbers(factsForAi()), ...numbers(text)]);
  const kept = answer
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => numbers(sentence).every((n) => known.has(n)) && !SPELLED.test(sentence) && inUkrainian(sentence))
    .join(' ');
  return kept.length > 60
    ? kept
    : 'Точно відповісти на це не можу. Перевірте на suip.gov.cz (інспекція праці) або mpsv.gov.cz, там пояснюють безкоштовно.';
}

const WINDOW = 10 * 60 * 1000;
const PER_PERSON = 15;
const visits = new Map();

function tooMany(ip) {
  const now = Date.now();
  if (visits.size > 5000) visits.clear();
  const recent = (visits.get(ip) || []).filter((time) => now - time < WINDOW);
  recent.push(now);
  visits.set(ip, recent);
  return recent.length > PER_PERSON;
}

async function ask({ host, model, extra }, text, before) {
  const response = await fetch(host.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${host.key()}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(7000),
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system() },
        ...(before ? [{ role: 'user', content: before }, { role: 'assistant', content: '{"kind":"search"}' }] : []),
        { role: 'user', content: text },
      ],
      temperature: 0.2,
      max_completion_tokens: 800,
      response_format: { type: 'json_object' },
      ...extra,
    }),
  });
  if (!response.ok) throw new Error(`${model}: ${response.status}`);
  const data = await response.json();
  const answer = JSON.parse(data.choices[0].message.content);
  if (answer.kind === 'talk' && typeof answer.answer === 'string' && answer.answer.trim()) {
    return { kind: 'talk', answer: withoutInvented(answer.answer.trim().slice(0, 1200), text) };
  }
  if (answer.kind === 'search') return answer;
  throw new Error(`${model}: unexpected answer`);
}

const clean = (value) => (typeof value === 'string' ? value.trim().slice(0, 300) : '');

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const text = clean(req.body?.text);
  if (!text) return res.status(400).json({ error: 'Text is required' });

  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  if (tooMany(ip)) return res.status(429).json({ error: 'Too many requests' });

  for (const option of MODELS) {
    if (!option.host.key()) continue;
    try {
      return res.status(200).json(await ask(option, text, clean(req.body?.before)));
    } catch (error) {
      console.error('Assistant model failed:', error.message);
    }
  }
  return res.status(503).json({ error: 'Assistant is unavailable' });
}
