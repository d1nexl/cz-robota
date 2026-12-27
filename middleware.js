// middleware.js — Vercel Routing Middleware.
// Для кожної HTML-сторінки віддає той самий index.html, але з правильними
// <title>, description, canonical, robots і JSON-LD у вихідному HTML,
// стартовим вмістом у #root (той самий, що потім рендерить React)
// і правильним HTTP-статусом (404 для неіснуючих сторінок).
// Однаково для людей і для ботів (це не клоакінг).
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  CITIES,
  PROFESSIONS,
  FILTERS,
  STATIC_PAGES,
  LEGACY_REDIRECTS,
  parseListingParams,
  listingPath,
  listingMeta,
  cityMeta,
  listingRestParams,
  shouldIndexListing,
  isNoindexPath,
  jobMeta,
  buildJobPosting,
  cleanCity,
} from './src/seo/config.js';
import { isBadBot } from './src/utils/badBots.js';
import { fetchSitemapJobs, buildSitemap } from './src/seo/sitemap.js';
import { INSIGHTS_FIELDS, insightsHtml, pageTextHtml, staticPageHtml } from './src/seo/pages.js';
import { POPULAR, TEXT_FIELDS, homeText, listingText } from './src/seo/texts.js';

export const config = {
  matcher: ['/((?!api/|assets/|_vercel/).*)'],
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOB_LIST_FIELDS = 'id,title,city,salary,company';

// Маршрути SPA, які існують (усе інше — 404)
const SPA_PREFIXES = [
  '/job/',
  '/jobs/',
  '/city/',
  '/gig/',
  '/resume/',
  '/profile',
  '/applications/inbox',
  '/applications/my',
  '/saved',
  '/my-jobs',
  '/admin',
  '/auth/callback',
  '/reset-password',
  '/tg',
  '/tg-outjob',
  '/vinegret',
  '/prace',
  '/gromada',
];

// ---------- Стара адреса www ----------
// Сайт раніше жив на www і залишив там service worker, який показує сторінки з кешу
// й не доходить до редиректу. Скрипт service worker не може бути редиректом, тому
// /sw.js на www віддаємо напряму (200): він чистить кеш, видаляє себе і
// перезавантажує відкриті вкладки — далі спрацьовує звичайний редирект на SITE_URL.
const WWW_HOST = `www.${new URL(SITE_URL).hostname}`;

const WWW_CLEANUP_SW = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await self.clients.claim();
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
    await self.registration.unregister();
    const tabs = await self.clients.matchAll({ type: 'window' });
    await Promise.all(tabs.map((tab) => tab.navigate(tab.url).catch(() => {})));
  })());
});
`;

const handleWww = (url) => {
  if (url.pathname === '/sw.js') {
    return new Response(WWW_CLEANUP_SW, {
      headers: {
        'content-type': 'application/javascript; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  }
  // саме склеювання рядків: new URL('//host', …) повів би на чужий домен
  return Response.redirect(`${SITE_URL}${url.pathname}${url.search}`, 308);
};

// Чужий сайт не може показати наш у себе в рамці, а браузер не вгадує тип файлів. Те саме для файлів у vercel.json
const PROTECTION = {
  'x-frame-options': 'SAMEORIGIN',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

const next = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const jsonLd = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');

// ---------- Supabase REST ----------
async function rest(path, { count = false } = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      ...(count ? { Prefer: 'count=exact' } : {}),
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  const data = await res.json();
  let total = Array.isArray(data) ? data.length : 0;
  const range = res.headers.get('content-range');
  if (count && range && range.includes('/')) {
    const n = parseInt(range.split('/')[1], 10);
    if (!Number.isNaN(n)) total = n;
  }
  return { data, total };
}

// Списки однакові для всіх, тому 10 хвилин беремо їх із пам'яті, а не з бази
const LIST_TTL = 10 * 60 * 1000;
const lists = new Map();

async function restList(path, options) {
  const known = lists.get(path);
  if (known && Date.now() - known.at < LIST_TTL) return known.answer;
  const answer = await rest(path, options);
  if (lists.size > 300) lists.clear();
  lists.set(path, { answer, at: Date.now() });
  return answer;
}

async function fetchJobList(sel, limit = 30) {
  const filters = listingRestParams(sel);
  const byGender = FILTERS[sel.filter]?.field === 'gender_audience' ? 'gender_audience.desc,' : '';
  const q = `jobs?select=${JOB_LIST_FIELDS}${filters ? `&${filters}` : ''}&order=${byGender}created_at.desc&limit=${limit}`;
  return restList(q, { count: true });
}

// Цифри й відповіді під вакансіями. Якщо база не відповіла, сторінка просто буде без них
async function listingTextHtml(sel) {
  try {
    const filters = listingRestParams(sel);
    const { data } = await restList(`jobs?select=${TEXT_FIELDS}&${filters}&limit=1000`);
    return pageTextHtml(listingText(sel, data));
  } catch (error) {
    console.error('Listing text error:', error);
    return '';
  }
}

// Для головної потрібні всі вакансії, тому готовий текст тримаємо 15 хвилин
const HOME_TEXT_TTL = 15 * 60 * 1000;
let homeTextCache = { html: null, at: 0 };

async function homeTextHtml() {
  if (!homeTextCache.html || Date.now() - homeTextCache.at > HOME_TEXT_TTL) {
    try {
      const { data } = await rest(`jobs?select=${TEXT_FIELDS}&limit=1000`);
      homeTextCache = { html: pageTextHtml(homeText(data)), at: Date.now() };
    } catch (error) {
      console.error('Home text error:', error);
      return homeTextCache.html || pageTextHtml(homeText([]));
    }
  }
  return homeTextCache.html;
}

// ---------- HTML-фрагменти ----------
function headTags({ title, description, canonical, noindex, image, ld = [] }) {
  const url = canonical ? `${SITE_URL}${canonical}` : null;
  const img = image || DEFAULT_OG_IMAGE;
  const t = [];
  t.push(`<title>${esc(title)}</title>`);
  if (description) t.push(`<meta data-rh="true" name="description" content="${esc(description)}" />`);
  t.push(
    `<meta data-rh="true" name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
  );
  if (!noindex && url) t.push(`<link data-rh="true" rel="canonical" href="${esc(url)}" />`);
  t.push(`<meta data-rh="true" property="og:site_name" content="${SITE_NAME}" />`);
  t.push('<meta data-rh="true" property="og:locale" content="uk_UA" />');
  t.push('<meta data-rh="true" property="og:type" content="website" />');
  t.push(`<meta data-rh="true" property="og:title" content="${esc(title)}" />`);
  if (description) t.push(`<meta data-rh="true" property="og:description" content="${esc(description)}" />`);
  if (url) t.push(`<meta data-rh="true" property="og:url" content="${esc(url)}" />`);
  t.push(`<meta data-rh="true" property="og:image" content="${esc(img)}" />`);
  t.push('<meta data-rh="true" name="twitter:card" content="summary_large_image" />');
  t.push(`<meta data-rh="true" name="twitter:title" content="${esc(title)}" />`);
  if (description) t.push(`<meta data-rh="true" name="twitter:description" content="${esc(description)}" />`);
  t.push(`<meta data-rh="true" name="twitter:image" content="${esc(img)}" />`);
  for (const item of ld.filter(Boolean)) {
    t.push(`<script data-rh="true" type="application/ld+json">${jsonLd(item)}</script>`);
  }
  return t.join('\n    ');
}

function breadcrumb(name, path) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Головна', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name, item: `${SITE_URL}${path}` },
    ],
  };
}

function jobLinksHtml(jobs) {
  if (!jobs?.length) return '';
  return `<ul>${jobs
    .map(
      (j) =>
        `<li><a href="/job/${esc(j.id)}">${esc(j.title)}</a>${j.city ? ` — ${esc(cleanCity(j.city))}` : ''}${j.salary ? `, ${esc(j.salary)}` : ''}</li>`,
    )
    .join('')}</ul>`;
}

function navLinksHtml() {
  const cities = Object.entries(CITIES)
    .map(([slug, c]) => `<a href="/city/${slug}">Робота в ${esc(c.nameLoc)}</a>`)
    .join(' · ');
  const profs = Object.entries(PROFESSIONS)
    .map(([slug, p]) => `<a href="/jobs/${slug}">Робота ${esc(p.nameIn)}</a>`)
    .join(' · ');
  const filters = Object.entries(FILTERS)
    .map(([slug, f]) => `<a href="/jobs/${slug}">${esc(f.title)}</a>`)
    .join(' · ');
  return `<nav><p>${cities}</p><p>${profs}</p><p>${filters}</p></nav>`;
}

const wrapBody = (inner) =>
  `<div style="max-width:1100px;margin:0 auto;padding:110px 16px 40px;font-family:system-ui,sans-serif;color:#334155;line-height:1.6">${inner}</div>`;

// Аналітиці потрібні всі вакансії, тому готовий текст тримаємо 15 хвилин
const INSIGHTS_TTL = 15 * 60 * 1000;
let insightsCache = { html: null, at: 0 };

async function insightsBody() {
  if (!insightsCache.html || Date.now() - insightsCache.at > INSIGHTS_TTL) {
    try {
      const { data } = await rest(`jobs?select=${INSIGHTS_FIELDS}&limit=1000`);
      insightsCache = { html: insightsHtml(data), at: Date.now() };
    } catch (error) {
      console.error('Insights error:', error);
      return insightsCache.html || insightsHtml();
    }
  }
  return insightsCache.html;
}

// ---------- Визначення сторінки ----------
async function resolvePage(pathname) {
  // Головна
  if (pathname === '/') {
    const page = STATIC_PAGES['/'];
    const [{ data }, text] = await Promise.all([fetchJobList({}, 30).catch(() => ({ data: [] })), homeTextHtml()]);
    const popular = POPULAR.map(({ to, label }) => `<a href="${to}">${esc(label)}</a>`).join(' · ');
    return {
      status: 200,
      head: { title: page.title, description: page.description, canonical: '/' },
      body: wrapBody(
        `<h1>Робота в Чехії для українців</h1><p>${esc(page.description)}</p><h2>Свіжі вакансії</h2>${jobLinksHtml(data)}${text}<p>${popular}</p>${navLinksHtml()}`,
      ),
    };
  }

  // Статичні сторінки
  if (STATIC_PAGES[pathname]) {
    const page = STATIC_PAGES[pathname];
    return {
      status: 200,
      head: { title: page.title, description: page.description, canonical: pathname },
      body: wrapBody(`${pathname === '/insights' ? await insightsBody() : staticPageHtml(pathname)}${navLinksHtml()}`),
    };
  }

  // Вакансія
  const jobMatch = pathname.match(/^\/job\/([^/]+)(?:\/[^/]*)?$/);
  if (jobMatch) {
    const id = jobMatch[1];
    if (!UUID_RE.test(id)) return null; // старі короткі id — нехай обробляє SPA
    const { data } = await rest(`jobs?id=eq.${id}&select=*&limit=1`);
    const job = data?.[0];
    if (!job) {
      return {
        status: 404,
        head: { title: `Вакансію не знайдено | ${SITE_NAME}`, noindex: true },
        body: wrapBody('<h1>Вакансію не знайдено</h1><p>Можливо, її було видалено або термін дії минув.</p>' + navLinksHtml()),
      };
    }
    const meta = jobMeta(job);
    const path = `/job/${job.id}`;
    const desc = String(job.description || '').slice(0, 2000);
    return {
      status: 200,
      head: {
        title: meta.title,
        description: meta.description,
        canonical: path,
        image: job.image_url || undefined,
        ld: [buildJobPosting(job), breadcrumb(job.title, path)],
      },
      body: wrapBody(
        `<h1>${esc(meta.h1)}</h1><p>${[job.company, cleanCity(job.city), job.salary, job.schedule]
          .filter(Boolean)
          .map(esc)
          .join(' · ')}</p><div style="white-space:pre-line">${esc(desc)}</div><p><a href="/">Усі вакансії в Чехії</a></p>`,
      ),
    };
  }

  // Місто
  const cityMatch = pathname.match(/^\/city\/([^/]+)$/);
  if (cityMatch) {
    const slug = cityMatch[1];
    if (!CITIES[slug]) return notFound();
    const [{ data, total }, text] = await Promise.all([fetchJobList({ city: slug }), listingTextHtml({ city: slug })]);
    const meta = cityMeta(slug, total);
    return {
      status: 200,
      head: {
        title: meta.title,
        description: meta.description,
        canonical: `/city/${slug}`,
        noindex: total === 0,
        ld: [breadcrumb(`Робота в ${CITIES[slug].nameLoc}`, `/city/${slug}`)],
      },
      body: wrapBody(`<h1>${esc(meta.h1)}</h1><p>${esc(meta.description)}</p>${jobLinksHtml(data)}${text}${navLinksHtml()}`),
    };
  }

  // Категорії /jobs/...
  const listMatch = pathname.match(/^\/jobs\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?$/);
  if (listMatch) {
    const sel = parseListingParams(listMatch[1], listMatch[2], listMatch[3]);
    if (!sel.valid) return notFound();
    const [{ data, total }, text] = await Promise.all([fetchJobList(sel), listingTextHtml(sel)]);
    const meta = listingMeta(sel, total);
    const path = listingPath(sel);
    return {
      status: 200,
      head: {
        title: meta.title,
        description: meta.description,
        canonical: path,
        noindex: !shouldIndexListing(sel, total),
        ld: [breadcrumb(meta.h1, path)],
      },
      body: wrapBody(`<h1>${esc(meta.h1)}</h1><p>${esc(meta.description)}</p>${jobLinksHtml(data)}${text}${navLinksHtml()}`),
    };
  }

  // Готова вакансія для роботодавця. Цей текст він бачить під посиланням у WhatsApp чи Viber
  if (/^\/gotova\/[^/]+$/.test(pathname)) {
    return {
      status: 200,
      head: {
        title: 'Ваша вакансія готова',
        description: 'Відкрийте, перевірте й натисніть «Опублікувати». Це безкоштовно.',
        noindex: true,
      },
      body: '',
    };
  }

  // Приватні / службові сторінки
  if (isNoindexPath(pathname)) {
    return { status: 200, head: { title: `${SITE_NAME} — робота в Чехії для українців`, noindex: true }, body: '' };
  }

  // Інші сторінки SPA (наприклад /gig/:id) — без змін
  if (SPA_PREFIXES.some((p) => pathname === p || pathname.startsWith(p.endsWith('/') ? p : `${p}/`))) {
    return null;
  }

  return notFound();
}

function notFound() {
  return {
    status: 404,
    head: { title: `Сторінку не знайдено | ${SITE_NAME}`, noindex: true },
    body: wrapBody(`<h1>Сторінку не знайдено</h1><p><a href="/">Перейти до вакансій</a></p>${navLinksHtml()}`),
  };
}

// index.html кешуємо в межах інстансу, але ненадовго: у мить викладання нової версії
// сюди може потрапити ще стара сторінка, і тоді люди бачили б її, доки кеш не вийде
let shellCache = { html: null, at: 0 };
async function getShell(origin, cookie) {
  if (shellCache.html && Date.now() - shellCache.at < 15 * 1000) return shellCache.html;
  // cookie потрібен лише для захищених preview-деплоїв Vercel
  const res = await fetch(`${origin}/index.html`, { cache: 'no-store', headers: cookie ? { cookie } : {} });
  if (!res.ok) throw new Error(`shell ${res.status}`);
  const html = await res.text();
  if (!html.includes('<!--seo:start-->')) throw new Error('shell without seo markers');
  shellCache = { html, at: Date.now() };
  return html;
}

// ---------- Живий sitemap.xml ----------
const SITEMAP_TTL = 15 * 60 * 1000;
let sitemapCache = { xml: null, at: 0 };

async function sitemapResponse(request) {
  if (!sitemapCache.xml || Date.now() - sitemapCache.at > SITEMAP_TTL) {
    try {
      sitemapCache = { xml: buildSitemap(await fetchSitemapJobs()).xml, at: Date.now() };
    } catch (error) {
      console.error('Sitemap error:', error);
      // база недоступна: попередня версія або копія зі збірки (public/sitemap.xml)
      if (!sitemapCache.xml) return next();
    }
  }
  return new Response(request.method === 'HEAD' ? null : sitemapCache.xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      'x-sitemap': 'live',
    },
  });
}

export default async function middleware(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return next();

  const url = new URL(request.url);
  const { pathname } = url;

  if (url.hostname === WWW_HOST) return handleWww(url);

  if (pathname === '/sitemap.xml') return sitemapResponse(request);

  // файли (robots.txt, іконки, sw.js …) — без змін
  if (/\.[a-z0-9]+$/i.test(pathname)) return next();

  if (isBadBot(request.headers.get('user-agent'))) {
    return new Response('Forbidden', { status: 403, headers: { 'cache-control': 'no-store' } });
  }

  // старі адреси → нові (301)
  if (LEGACY_REDIRECTS[pathname]) {
    return Response.redirect(new URL(LEGACY_REDIRECTS[pathname], url.origin), 301);
  }
  if (pathname.startsWith('/category/')) {
    return Response.redirect(new URL('/', url.origin), 301);
  }

  try {
    const page = await resolvePage(pathname);
    if (!page) return next();

    const shell = await getShell(url.origin, request.headers.get('cookie'));
    const start = shell.indexOf('<!--seo:start-->');
    const end = shell.indexOf('<!--seo:end-->') + '<!--seo:end-->'.length;
    let html = `${shell.slice(0, start)}${headTags(page.head)}${shell.slice(end)}`;
    // функція, а не рядок: інакше «$&» у тексті оголошення зіпсував би сторінку
    if (page.body) html = html.replace('<!--seo:body-->', () => page.body);

    return new Response(request.method === 'HEAD' ? null : html, {
      status: page.status,
      headers: {
        ...PROTECTION,
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, must-revalidate',
        'x-robots-tag': page.head.noindex ? 'noindex' : 'all',
      },
    });
  } catch (error) {
    console.error('SEO middleware error:', error);
    return next();
  }
}
