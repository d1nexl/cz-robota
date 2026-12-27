// Програми, які без користі для сайту скачують його сторінки: збирачі даних і SEO-сервіси.
// Пошуковиків (Google, Bing, Seznam), прев'ю в месенджерах і ШІ-пошуку тут немає: вони приводять людей.
// Той самий список є в public/robots.txt.
const BAD =
  /bytespider|headlesschrome|petalbot|ahrefsbot|semrushbot|mj12bot|dotbot|dataforseobot|blexbot|serpstatbot|megaindex|zoominfobot|barkrowler|scrapy|python-requests|aiohttp|httrack|wget/i;

export const isBadBot = (userAgent) => BAD.test(userAgent || '');
