// src/seo/sitemap.js
// Побудова sitemap.xml. Використовують:
//  - middleware.js — живий /sitemap.xml зі свіжими вакансіями з бази;
//  - vite-plugin-sitemap.js — запасна копія public/sitemap.xml під час збірки.
// Принципи:
//  - лише канонічні адреси на https://robota-cz.cz (без www, без slug);
//  - лише ті комбіновані сторінки, де реально є вакансії;
//  - вакансії — тільки актуальні (JOB_FRESH_DAYS), з реальним lastmod.
import {
  SITE_URL,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  PROFESSIONS,
  CITIES,
  FILTERS,
  STATIC_PAGES,
  jobMatches,
  listingPath,
  shouldIndexListing,
  isJobFresh,
  jobPath,
} from './config.js';

const JOB_FIELDS = [
  'id',
  'city',
  'normalized_city',
  'industry',
  'housing',
  'language',
  'couples',
  'gender_audience',
  'contract_type',
  'work_type',
  'experience',
  'advances',
  'medical_insurance',
  'created_at',
  'edited_at',
  'confirmed_at',
  'title',
].join(',');
const PAGE_SIZE = 1000;

export async function fetchSitemapJobs() {
  const all = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/jobs?select=${JOB_FIELDS}&order=created_at.desc,id&limit=${PAGE_SIZE}&offset=${offset}`,
      {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    const page = await res.json();
    all.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  // Порожня відповідь — це майже напевно збій, а не сайт без вакансій
  if (!all.length) throw new Error('Supabase returned no jobs');
  return all;
}

// Справжня дата: коли додали, змінили текст або підтвердили. updated_at не годиться, його міняє кожен перегляд
const changedAt = (job) =>
  [job.created_at, job.edited_at, job.confirmed_at].filter(Boolean).sort((a, b) => new Date(b) - new Date(a))[0];

const latest = (jobs) =>
  jobs.reduce((max, j) => {
    const t = j.created_at || '';
    return t > max ? t : max;
  }, '');

function listingEntries(jobs) {
  const entries = [];
  const add = (sel, priority) => {
    const matched = jobs.filter((j) => jobMatches(j, sel));
    if (!shouldIndexListing(sel, matched.length)) return;
    entries.push({
      loc: listingPath(sel),
      lastmod: latest(matched),
      changefreq: 'daily',
      priority,
    });
  };

  for (const city of Object.keys(CITIES)) add({ city }, 0.9);
  for (const profession of Object.keys(PROFESSIONS)) add({ profession }, 0.8);
  for (const filter of Object.keys(FILTERS)) add({ filter }, 0.8);
  for (const profession of Object.keys(PROFESSIONS))
    for (const city of Object.keys(CITIES)) add({ profession, city }, 0.7);
  for (const filter of Object.keys(FILTERS))
    for (const city of Object.keys(CITIES)) add({ filter, city }, 0.7);
  for (const profession of Object.keys(PROFESSIONS))
    for (const city of Object.keys(CITIES))
      for (const filter of Object.keys(FILTERS)) add({ profession, city, filter }, 0.5);

  return entries;
}

const xmlEscape = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function toXml(urls) {
  const body = urls
    .map((u) => {
      const lines = [`    <loc>${xmlEscape(`${SITE_URL}${u.loc}`)}</loc>`];
      if (u.lastmod) lines.push(`    <lastmod>${new Date(u.lastmod).toISOString()}</lastmod>`);
      if (u.changefreq) lines.push(`    <changefreq>${u.changefreq}</changefreq>`);
      if (u.priority !== undefined) lines.push(`    <priority>${u.priority.toFixed(1)}</priority>`);
      return `  <url>\n${lines.join('\n')}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

export function buildSitemap(jobs) {
  const newest = latest(jobs);
  const urls = Object.entries(STATIC_PAGES).map(([loc, p]) => ({
    loc,
    changefreq: p.changefreq,
    priority: p.priority,
    lastmod: loc === '/' ? newest : undefined,
  }));

  urls.push(...listingEntries(jobs));

  for (const job of jobs) {
    if (!isJobFresh(job)) continue;
    urls.push({
      loc: jobPath(job),
      lastmod: changedAt(job),
      changefreq: 'weekly',
      priority: 0.6,
    });
  }

  return { xml: toXml(urls), count: urls.length };
}
