import { jobCityId } from './cityMatch.js';
import { isNearby } from './nearby.js';

// Усі умови пошуку в одному місці: підписи, порядок і те, як вони перевіряються.
// Цим користуються список вакансій, резюме, фушки й вікно фільтрів

export const EMPTY_FILTERS = {
  cities: [],
  industries: [],
  languages: [],
  workType: [],
  contracts: [],
  employment: [],
  experience: [],
  housing: [],
  insurance: [],
  advances: [],
  genderAudience: [],
  couples: null,
  remote: null,
  // «Поруч зі мною»: { name, lat, lon, km }, лише для вакансій
  near: null,
};

const labels = (item) => (item.tags || []).map((tag) => String(tag?.label ?? tag ?? '').toLowerCase());
const hasTag = (item, words) => labels(item).some((label) => words.some((word) => label.includes(word)));
const isOneOf = (value, words) =>
  Boolean(value) && words.some((word) => String(value).toLowerCase().includes(word));

const LANGUAGE_TAGS = {
  bez: ['без чеської', 'bez'],
  bazova: ['базова чеська', 'bazova'],
  vilna: ['вільна чеська', 'vilna'],
};
const CONTRACT_WORDS = { hpp: ['hpp'], dpc: ['dpč', 'dpc'], dpp: ['dpp'] };
const EMPLOYER_WORDS = {
  direct: ['прямий роботодавець', 'direct'],
  agency: ['через агентство', 'agency'],
};
const SCHEDULE = { full: 'Повна зайнятість', part: 'Часткова зайнятість', shift: 'Змінний графік' };

const cities = {
  key: 'cities',
  title: 'Місто',
  icon: 'pin',
  options: [
    ['praha', 'Прага'],
    ['brno', 'Брно'],
    ['plzen', 'Пльзень'],
    ['ostrava', 'Острава'],
    ['mlada', 'Млада-Болеслав'],
    ['liberec', 'Ліберець'],
    ['olomouc', 'Оломоуц'],
    ['ceske', 'Чеські Будейовиці'],
    ['hradec', 'Градець-Кралове'],
    ['other', 'Інші міста'],
  ],
  test: (item, id) => jobCityId(item) === id,
};
const employment = {
  key: 'employment',
  title: 'Графік',
  icon: 'clock',
  options: [
    ['full', 'Повний день'],
    ['part', 'Неповний день'],
    ['shift', 'Зміни'],
  ],
  short: { part: 'Неповний' },
  test: (item, id) => item.schedule === SCHEDULE[id],
};
const experience = {
  key: 'experience',
  title: 'Досвід',
  icon: 'star',
  options: [
    ['no', 'Без досвіду'],
    ['junior', 'Невеликий'],
    ['senior', 'Великий'],
  ],
  test: (item, id) => item.experience === id,
};
const languages = {
  key: 'languages',
  title: 'Чеська мова',
  icon: 'talk',
  options: [
    ['bez', 'Не потрібна'],
    ['bazova', 'Базова'],
    ['vilna', 'Вільна'],
  ],
};

const JOB_GROUPS = [
  {
    key: 'industries',
    title: 'Робота',
    options: [
      ['zavod', 'Завод'],
      ['sklad', 'Склад'],
      ['budivn', 'Будівництво'],
      ['pryb', 'Прибирання'],
      ['vodiy', 'Водій'],
      ['kuhnia', 'Кухня'],
      ['office', 'Офіс'],
      ['it', 'IT'],
      ['med', 'Медицина'],
      ['education', 'Освіта'],
    ],
    test: (job, id) => job.industry?.toLowerCase() === id,
  },
  cities,
  {
    key: 'housing',
    title: 'Житло',
    icon: 'home',
    options: [
      ['provide', 'Надають'],
      ['help', 'Допоможуть знайти'],
      ['not', 'Без житла'],
    ],
    // Короткий підпис для кнопки в ряду
    short: { help: 'Допоможуть' },
    test: (job, id) => job.housing === id,
  },
  { ...languages, test: (job, id) => hasTag(job, LANGUAGE_TAGS[id]) },
  experience,
  employment,
  {
    key: 'contracts',
    title: 'Договір',
    icon: 'doc',
    options: [
      ['hpp', 'HPP', 'повний'],
      ['dpc', 'DPČ', 'частковий'],
      ['dpp', 'DPP', 'підробіток'],
    ],
    test: (job, id) =>
      hasTag(job, CONTRACT_WORDS[id]) ||
      isOneOf(job.contractType, CONTRACT_WORDS[id]),
  },
  {
    key: 'workType',
    title: 'Хто наймає',
    icon: 'work',
    options: [
      ['direct', 'Сам роботодавець'],
      ['agency', 'Агентство'],
    ],
    test: (job, id) =>
      hasTag(job, EMPLOYER_WORDS[id]) ||
      isOneOf(job.workType, EMPLOYER_WORDS[id]),
  },
  {
    key: 'genderAudience',
    title: 'Для кого',
    icon: 'people',
    // Робота «для всіх» підходить і чоловікам, і жінкам
    options: [
      ['male', 'Для чоловіків'],
      ['female', 'Для жінок'],
    ],
    test: (job, id) => job.gender_audience === id || job.gender_audience === 'all',
  },
];

// Умови «так або не важливо». on: значення, яке лежить у фільтрі, коли вибрано
export const JOB_PERKS = [
  { key: 'advances', label: 'Є аванси', icon: 'coin', on: ['yes'], off: [], test: (job) => job.advances === true },
  {
    key: 'insurance',
    label: 'Є страхування',
    icon: 'shield',
    on: ['yes'],
    off: [],
    test: (job) => job.medical_insurance === true,
  },
  { key: 'couples', label: 'Можна парою', icon: 'heart', on: true, off: null, test: (job) => job.couples === true },
  { key: 'remote', label: 'Віддалено', icon: 'it', on: true, off: null, test: (job) => job.remote === true },
];

export const FILTERS = {
  vacancy: { groups: JOB_GROUPS, perks: JOB_PERKS },
  gigs: { groups: [cities], perks: [] },
  resume: {
    groups: [
      cities,
      { ...languages, options: [['bez', 'Не знає'], ...languages.options.slice(1)], test: (cv, id) => cv.language === id },
      experience,
      employment,
    ],
    perks: [],
  },
};

export const perkOn = (filters, { key, on }) =>
  Array.isArray(on) ? filters[key].includes(on[0]) : filters[key] === on;

const passes = (item, group, filters) =>
  !filters[group.key]?.length || filters[group.key].some((id) => group.test(item, id));

const passesPerk = (item, perk, filters) => !perkOn(filters, perk) || perk.test(item);

export const filterItems = (type, items, filters, skip) => {
  const { groups, perks } = FILTERS[type];
  const near = type === 'vacancy' && skip !== 'near' ? filters.near : null;
  return (items || []).filter(
    (item) =>
      (!near || isNearby(item, near)) &&
      groups.every((group) => group.key === skip || passes(item, group, filters)) &&
      perks.every((perk) => perk.key === skip || passesPerk(item, perk, filters)),
  );
};

// Скільки оголошень дасть кожен варіант разом з рештою вибраних умов
export function countOptions(type, items, filters) {
  const { groups, perks } = FILTERS[type];
  const counts = {};
  groups.forEach((group) => {
    const rest = filterItems(type, items, filters, group.key);
    group.options.forEach(([id]) => {
      counts[`${group.key}:${id}`] = rest.filter((item) => group.test(item, id)).length;
    });
  });
  perks.forEach((perk) => {
    counts[perk.key] = filterItems(type, items, filters, perk.key).filter(perk.test).length;
  });
  return counts;
}

const nearLabel = ({ name, km }) => `${name}, до ${km} км`;

// Вибране зараз: підпис і те, на що змінити фільтри, щоб прибрати цю умову
export function chosenFilters(type, filters) {
  const { groups, perks } = FILTERS[type];
  return [
    ...(type === 'vacancy' && filters.near ? [{ id: 'near', label: nearLabel(filters.near), without: { near: null } }] : []),
    ...groups.flatMap((group) =>
      group.options
        .filter(([id]) => filters[group.key]?.includes(id))
        .map(([id, label]) => ({
          id: `${group.key}:${id}`,
          label: ['languages', 'housing'].includes(group.key) ? `${group.title}: ${label.toLowerCase()}` : label,
          without: { [group.key]: filters[group.key].filter((item) => item !== id) },
        })),
    ),
    ...perks
      .filter((perk) => perkOn(filters, perk))
      .map((perk) => ({ id: perk.key, label: perk.label, without: { [perk.key]: perk.off } })),
  ];
}
