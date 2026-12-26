import { findAdvice } from './jobAdvice';
import { plural } from './plural';
import { describe, findJobs, mergeQuery, readAnswer, readQuery, toFilters } from './jobSearch';

// Розмова з помічником: що відповісти на повідомлення. Вакансії шукає jobSearch,
// ШІ кличемо лише тоді, коли звичайний пошук не зрозумів запит

const simple = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();

const MORE = /^((а |і |й )?(є )?(ще|еще|більше|наступні|далі|інші)|(покажи|давай|дай|є|хочу|показать) (мені )?(ще|еще|більше|інші|інших|наступні))( (варіанти|вакансії|роботи|роботу|щось|є))?$/;

const TALKS = [
  [
    /^(привіт|привет|вітаю|добрий день|доброго дня|добрий вечір|добрий ранок|здравствуйте|здрастуйте|хай|hello|hi|ahoj|dobrý den)( (привіт|робік|всім|як справи))*$/,
    { text: 'Привіт! Напишіть, у якому місті й кого ви шукаєте, наприклад «склад у Брно з житлом».' },
  ],
  [
    /^(дякую|дуже дякую|спасибі|спасибо|дяк|děkuji|супер|клас|добре|ок|ok|окей|зрозуміло)( (дякую|дуже|велике|супер|тобі|вам))*$/,
    { text: 'Прошу! Якщо треба ще щось знайти, пишіть.' },
  ],
  [
    /(хто ти|що ти (вмієш|можеш)|ти (бот|робот|людина)|кто ты|что ты умеешь|як тебе (звати|звуть))/,
    {
      text: 'Я Робік, помічник Robota-CZ. Шукаю серед вакансій на сайті за містом, професією, житлом, оплатою та іншим. Пишіть звичайними словами.',
    },
  ],
  [
    /(пода|дат|дод|размест|розміст|опублік|опублик|створ|выстав|вистав)\p{L}* .*(оголош|объяв|ваканс|резюме)/u,
    { text: 'Дати оголошення можна за кілька хвилин: виберіть, що публікуєте, і заповніть коротку форму.', action: { label: 'Дати оголошення', page: 'post' } },
  ],
  [
    /(як|как) .*(відгукн|откликн|звязат|связат|подати заявк|подать заявк|написати роботод)/,
    {
      text: 'Відкрийте вакансію й натисніть «Відгукнутись» або покажіть контакти роботодавця. Для цього треба увійти в акаунт. Відповідь прийде у «Мої відгуки».',
    },
  ],
  [
    /(фушк|халтур|разов\p{L}* робот)/u,
    { text: 'Разова робота на день чи кілька годин є в розділі «Фушки».', action: { label: 'Відкрити фушки', page: 'gigs' } },
  ],
  [
    /(підтримк|поддержк|звязатися з вами|написати вам|технічн\p{L}* проблем)/u,
    { text: 'Напишіть нам, відповість людина.', action: { label: 'Написати в підтримку', page: 'support' } },
  ],
];

const QUESTION = /^(як|чому|чи|що|хто|скільки|коли|які|яка|який|навіщо|как|почему|что|сколько|когда|какие|какой|можно|можна|треба)\s/;
const FOLLOW_UP = /^(а|і|й|та|але|ще|тільки|лише|только|и|но|або|или)\s/;

async function askAi(text, before) {
  const response = await fetch('/api/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, before }),
    signal: AbortSignal.timeout(16000),
  });
  if (!response.ok) throw new Error(`assistant ${response.status}`);
  return response.json();
}

const listed = (parts) => parts.map(({ label }) => label).join(', ');

// Уточнення під відповіддю: лише ті, після яких щось лишиться і щось зміниться
const REFINE = [
  { label: 'З житлом', icon: 'home', patch: { housing: ['provide'] } },
  { label: 'Для пари', icon: 'heart', patch: { couples: true } },
  { label: 'Без досвіду', icon: 'star', patch: { experience: ['no'] } },
  { label: 'Без чеської', icon: 'talk', patch: { languages: ['bez'] } },
  { label: 'Де платять більше', icon: 'coin', patch: { pay: true } },
];

function refinements(jobs, query, total) {
  return REFINE.filter(({ patch }) => {
    const [[key, value]] = Object.entries(patch);
    const now = query[key];
    if (Array.isArray(now) ? now.length : now) return false;
    if (key === 'pay') return total > 3;
    const next = findJobs(jobs, { ...query, [key]: value });
    return !next.dropped.length && next.jobs.length > 0 && next.jobs.length < total;
  }).slice(0, 4);
}

export function searchReply(jobs, query) {
  const parts = describe(query);
  const { jobs: found, dropped } = findJobs(jobs, query);
  const kept = parts.filter(({ key }) => !dropped.includes(key));
  const lost = parts.filter(({ key }) => dropped.includes(key));
  const n = found.length;
  const count = `${n} ${plural(n, 'вакансію', 'вакансії', 'вакансій')}`;

  let text;
  if (!n) {
    text = 'Зараз такого немає. Спробуйте інше місто або напишіть, що ви вмієте робити.';
  } else if (lost.length) {
    text = `Точного збігу зараз немає. Знайшов ${count}: ${listed(kept)}. Не вийшло врахувати: ${listed(lost)}.`;
  } else if (parts.length) {
    text = `Знайшов ${count}: ${listed(parts)}.${n > 1 && query.pay ? ' Спершу ті, де платять більше.' : ''}`;
  } else {
    text = 'Ось вакансії, де платять найбільше.';
  }

  return {
    text,
    jobs: found,
    query,
    filters: n > 3 ? toFilters(query, dropped) : null,
    refine: n > 3 && !lost.length ? refinements(jobs, query, n) : [],
  };
}

export async function reply(text, { jobs, last }) {
  const said = simple(text);
  if (last?.query && MORE.test(said)) return { more: true };

  const talk = TALKS.find(([pattern]) => pattern.test(said));
  if (talk) return talk[1];

  const { query, known, guess, strange } = readQuery(text, jobs);
  const advice = findAdvice(said, {
    asked: text.includes('?'),
    searching: query.cities.length + query.towns.length + query.industries.length > 0,
  });
  if (advice) return advice;

  const short = said.split(' ').length <= 3 && !/(робот|ваканс|шука|ищу)/.test(said);
  const merged = last?.query && (FOLLOW_UP.test(`${said} `) || short) ? mergeQuery(last.query, query) : null;

  // Зачепились лише за одне слово з кількох або довгий запит зрозуміли не весь: ШІ розбереться краще
  const onlyWords = describe(query).every(({ key }) => key === 'words') && !query.pay;
  if (!known || (onlyWords && strange.length > 0) || (strange.length > 2 && said.length > 60)) {
    try {
      const answer = await askAi(text, last?.said);
      if (answer.kind === 'talk') return { text: answer.answer, note: 'Це написав ШІ, він може помилятись. Важливе перевірте на suip.gov.cz' };
      const smart = mergeQuery(query, readAnswer(answer, jobs));
      if (!known || smart.industries.length) smart.words = [];
      if (describe(smart).length || smart.pay) return searchReply(jobs, smart);
    } catch (error) {
      console.warn('AI is unavailable, using plain search:', error.message);
    }
  }

  if (!known && QUESTION.test(`${said} `)) {
    return {
      text: 'На це я поки не відповім. Подивіться відповіді на часті питання або напишіть нам.',
      action: { label: 'Відкрити питання', page: 'faq' },
    };
  }
  if (known || guess) {
    if (merged && known) {
      const together = searchReply(jobs, merged);
      // Разом з минулим запитом нічого не склалось: шукаємо лише нове
      if (!findJobs(jobs, merged).dropped.length) return together;
    }
    return searchReply(jobs, query);
  }
  return {
    text: 'Не зрозумів, яку роботу шукати. Напишіть місто або професію, наприклад «зварювальник, Пльзень».',
  };
}
