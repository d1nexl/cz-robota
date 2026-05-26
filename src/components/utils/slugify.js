// src/utils/slugify.js

export function generateSlug(title, city, id) {
  if (!title) return id;

  // Транслітерація української → латиниця
  const translitMap = {
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'h',
    ґ: 'g',
    д: 'd',
    е: 'e',
    є: 'ie',
    ж: 'zh',
    з: 'z',
    и: 'y',
    і: 'i',
    ї: 'i',
    й: 'i',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'kh',
    ц: 'ts',
    ч: 'ch',
    ш: 'sh',
    щ: 'shch',
    ь: '',
    ю: 'iu',
    я: 'ia',
    ' ': '-',
    ',': '',
    '?': '',
    '!': '',
    ';': '',
    ':': '',
    '\\': '',
    '/': '',
    '&': 'and',
    '"': '',
    "'": '',
    '`': '',
    '(': '',
    ')': '',
    '[': '',
    ']': '',
    '{': '',
    '}': '',
  };

  let slug = title.toLowerCase();
  for (let [uk, lat] of Object.entries(translitMap)) {
    slug = slug.split(uk).join(lat);
  }

  slug = slug.replace(/[^a-z0-9-]/g, '-');
  slug = slug.replace(/-+/g, '-');
  slug = slug.replace(/^-|-$/g, '');

  if (city) {
    let citySlug = city.toLowerCase();
    for (let [uk, lat] of Object.entries(translitMap)) {
      citySlug = citySlug.split(uk).join(lat);
    }
    citySlug = citySlug.replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    // Обмежуємо довжину міста
    if (citySlug.length > 30) citySlug = citySlug.slice(0, 30);
    slug = `${slug}-${citySlug}`;
  }

  // Обмежуємо загальну довжину
  if (slug.length > 55) slug = slug.slice(0, 55);
  slug = slug.replace(/-+$/, '');

  // Беремо перші 8 символів UUID
  const shortId = id?.slice(0, 8) || id;
  return `${slug}-${shortId}`;
}

export function extractIdFromSlug(slugOrId) {
  if (!slugOrId) return null;

  // Якщо це вже повний UUID (з дефісами) - повертаємо як є
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(slugOrId)) {
    return slugOrId;
  }

  // Шукаємо 6-8 символів в КІНЦІ рядка після останнього дефісу
  // Але тільки якщо це hex символи (a-f0-9)
  const hexPattern = /-([a-f0-9]{6,8})$/i;
  const match = slugOrId.match(hexPattern);

  if (match && match[1]) {
    return match[1]; // повертаємо короткий ID
  }

  // Fallback: беремо останні 8 символів після останнього дефісу
  const lastDashIndex = slugOrId.lastIndexOf('-');
  if (lastDashIndex !== -1) {
    const potentialId = slugOrId.slice(lastDashIndex + 1);
    if (
      potentialId.length >= 6 &&
      potentialId.length <= 12 &&
      /^[a-f0-9]+$/i.test(potentialId)
    ) {
      return potentialId;
    }
  }

  // Інакше повертаємо як є
  return slugOrId;
}
