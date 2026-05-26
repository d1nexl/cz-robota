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

  // Замінюємо всі не-букви/цифри на дефіс
  slug = slug.replace(/[^a-z0-9-]/g, '-');
  slug = slug.replace(/-+/g, '-');
  slug = slug.replace(/^-|-$/g, '');

  // Додаємо місто для унікальності та релевантності
  if (city) {
    let citySlug = city.toLowerCase();
    for (let [uk, lat] of Object.entries(translitMap)) {
      citySlug = citySlug.split(uk).join(lat);
    }
    citySlug = citySlug.replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    slug = `${slug}-${citySlug}`;
  }

  // Обмежуємо довжину та додаємо ID для гарантії унікальності
  if (slug.length > 60) slug = slug.slice(0, 60);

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

  // Якщо це slug формату "...-abcdef12"
  const parts = slugOrId.split('-');
  const lastPart = parts[parts.length - 1];

  // Якщо остання частина має 6-12 символів (короткий ID)
  if (lastPart && lastPart.length >= 6 && lastPart.length <= 12) {
    return lastPart;
  }

  // Інакше повертаємо як є
  return slugOrId;
}
