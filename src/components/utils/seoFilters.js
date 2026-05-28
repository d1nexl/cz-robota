// src/utils/seoFilters.js

// Професії (категорії робіт)
export const PROFESSIONS = {
  sklad: {
    name: 'Склад',
    nameUa: 'склад',
    filter: { industry: 'sklad' },
    description:
      'Комплектувальники, водії навантажувачів, приймальники, сортувальники',
  },
  zavod: {
    name: 'Завод',
    nameUa: 'завод',
    filter: { industry: 'zavod' },
    description: 'Оператори ліній, різноробочі, виробництво, фасувальники',
  },
  budivnytstvo: {
    name: 'Будівництво',
    nameUa: 'будівництво',
    filter: { industry: 'budivn' },
    description: 'Різноробочі, арматурники, бетонники, оздоблювальники',
  },
  logistika: {
    name: 'Логістика',
    nameUa: 'логістика',
    filter: { industry: 'logist' },
    description: 'Водії, експедитори, комірники, логісти',
  },
  virobnictvo: {
    name: 'Виробництво',
    nameUa: 'виробництво',
    filter: { industry: 'vyrob' },
    description: 'Оператори верстатів, контролери якості, майстри',
  },
  prybylnyky: {
    name: 'Прибиральники',
    nameUa: 'прибиральники',
    filter: { industry: 'prybyl' },
    description: 'Прибирання офісів, клінінг, домашній персонал',
  },
  kuryry: {
    name: "Кур'єри",
    nameUa: "кур'єри",
    filter: { industry: "kur'yer" },
    description: 'Доставка їжі, документів, товарів',
  },
  it: {
    name: 'IT',
    nameUa: 'айті',
    filter: { industry: 'it' },
    description: 'Розробка, тестування, підтримка',
  },
};

// Міста з назвами
export const CITIES = {
  praha: { name: 'Прага', nameCs: 'Praha' },
  brno: { name: 'Брно', nameCs: 'Brno' },
  plzen: { name: 'Плзень', nameCs: 'Plzeň' },
  ostrava: { name: 'Острава', nameCs: 'Ostrava' },
  liberec: { name: 'Ліберець', nameCs: 'Liberec' },
  hradec: { name: 'Градець-Кралове', nameCs: 'Hradec Králové' },
  olomouc: { name: 'Оломоуц', nameCs: 'Olomouc' },
  ceske: { name: 'Чеське Будейовіце', nameCs: 'České Budějovice' },
  mlada: { name: 'Млада Болеслав', nameCs: 'Mladá Boleslav' },
  pardubice: { name: 'Пардубиці', nameCs: 'Pardubice' },
  usti: { name: 'Усті-над-Лабем', nameCs: 'Ústí nad Labem' },
  zlin: { name: 'Злін', nameCs: 'Zlín' },
  karlovy: { name: 'Карлові Вари', nameCs: 'Karlovy Vary' },
};

// Фільтри (умови)
export const FILTERS = {
  ubytovani: {
    name: 'з житлом',
    nameUa: 'з житлом',
    filter: { housing: 'provide' },
    description: 'Вакансії з наданням житла',
  },
  'bez-znalosti-ceskogo': {
    name: 'без чеської',
    nameUa: 'без знання чеської',
    filter: { language: 'no_czech' },
    description: 'Чеська мова не потрібна',
  },
  'ihned-nastup': {
    name: 'терміново',
    nameUa: 'терміново',
    filter: { urgent: true },
    description: 'Терміновий набір, готові взяти одразу',
  },
  'vysoka-plata': {
    name: 'висока зарплата',
    nameUa: 'з високою зарплатою',
    filter: { minSalary: 30000 },
    description: 'Зарплата від 30 000 Kč',
  },
  'dlya-par': {
    name: 'для пар',
    nameUa: 'для сімейних пар',
    filter: { couples: true },
    description: 'Вакансії, які підходять для пар',
  },
  'bez-dosvidu': {
    name: 'без досвіду',
    nameUa: 'без досвіду роботи',
    filter: { experience: 'no_experience' },
    description: 'Досвід не потрібен',
  },
  'oficiyne-pracevlashtuvannya': {
    name: 'офіційне працевлаштування',
    nameUa: 'офіційне працевлаштування',
    filter: { contract_type: 'official' },
    description: 'Офіційне оформлення за трудовим договором',
  },
  'vydaniye-viz': {
    name: 'оформлення візи',
    nameUa: 'допомога з візою',
    filter: { visa_support: true },
    description: 'Допомога в оформленні візи та легалізації',
  },
};

// Генерація всіх можливих комбінацій для SEO
export function generateSEOCombinations() {
  const combinations = [];

  // Базові: професія + місто
  for (const [profSlug, prof] of Object.entries(PROFESSIONS)) {
    for (const [citySlug, city] of Object.entries(CITIES)) {
      combinations.push({
        slug: `jobs/${profSlug}/${citySlug}`,
        title: `${prof.name} в ${city.name} — вакансії для українців | Robota-CZ`,
        description: `Актуальні вакансії: ${prof.name.toLowerCase()} в ${city.name}. ${prof.description}. Офіційне працевлаштування, конкурентна зарплата.`,
        filters: { ...prof.filter, city: city.name },
        prof,
        city,
        filter: null,
      });
    }
  }

  // Розширені: професія + місто + фільтр
  for (const [profSlug, prof] of Object.entries(PROFESSIONS)) {
    for (const [citySlug, city] of Object.entries(CITIES)) {
      for (const [filterSlug, filterObj] of Object.entries(FILTERS)) {
        combinations.push({
          slug: `jobs/${profSlug}/${citySlug}/${filterSlug}`,
          title: `${prof.name} в ${city.name} ${filterObj.nameUa} — вакансії | Robota-CZ`,
          description: `${prof.name} в ${city.name} ${filterObj.nameUa}. ${filterObj.description}. ${prof.description}. Актуальні пропозиції роботи для українців.`,
          filters: { ...prof.filter, city: city.name, ...filterObj.filter },
          prof,
          city,
          filter: filterObj,
        });
      }
    }
  }

  // Базові: тільки професія (без міста)
  for (const [profSlug, prof] of Object.entries(PROFESSIONS)) {
    combinations.push({
      slug: `jobs/${profSlug}`,
      title: `${prof.name} в Чехії — всі вакансії | Robota-CZ`,
      description: `${prof.name} в Чехії для українців. ${prof.description}. ${Object.keys(CITIES).length}+ міст, офіційне працевлаштування.`,
      filters: { ...prof.filter },
      prof,
      city: null,
      filter: null,
    });
  }

  // Базові: тільки фільтр (без професії та міста)
  for (const [filterSlug, filterObj] of Object.entries(FILTERS)) {
    combinations.push({
      slug: `jobs/${filterSlug}`,
      title: `Робота ${filterObj.nameUa} в Чехії — вакансії | Robota-CZ`,
      description: `Вакансії ${filterObj.nameUa} в Чехії для українців. ${filterObj.description}. Найкращі пропозиції роботи.`,
      filters: { ...filterObj.filter },
      prof: null,
      city: null,
      filter: filterObj,
    });
  }

  return combinations;
}

// Отримати дані комбінації за slug
export function getSEOCombinationBySlug(slug) {
  const combinations = generateSEOCombinations();
  return combinations.find((comb) => comb.slug === slug);
}

// Парсинг URL і перетворення в фільтри
export function parseFiltersFromUrl(profession, city, filter) {
  const filters = {};

  if (profession && PROFESSIONS[profession]) {
    Object.assign(filters, PROFESSIONS[profession].filter);
  }

  if (city && CITIES[city]) {
    filters.city = CITIES[city].name;
    filters.normalizedCity = city;
  }

  if (filter && FILTERS[filter]) {
    Object.assign(filters, FILTERS[filter].filter);
  }

  return filters;
}
